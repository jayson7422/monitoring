import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  parseIcsEvents,
  getTargetDateBounds,
  doesEventMatchRoom,
  DEFAULT_CALENDAR_TIMEZONE
} from '../src/utils/calendarUtils.js';

const SECRETS_FILE_PATH = path.resolve(process.cwd(), 'server', '.calendar-secrets.json');

/**
 * Reads a server-only env var from process.env with fallback to .env.local / .env
 * (Vite dev server does not automatically populate non-VITE_ variables into process.env)
 */
function readServerEnv(key) {
  if (process.env[key]) return String(process.env[key]).trim();
  const candidates = ['.env.local', '.env'];
  for (const filename of candidates) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    try {
      const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const k = trimmed.slice(0, eqIdx).trim();
        if (k === key) {
          let val = trimmed.slice(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          return val.trim();
        }
      }
    } catch (_) {
      // ignore unreadable env file
    }
  }
  return '';
}

function getSupabaseAdminConfig() {
  const url = (readServerEnv('SUPABASE_URL') || readServerEnv('VITE_SUPABASE_URL')).replace(/\/+$/, '');
  const serviceRoleKey = readServerEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

function getEncryptionKeyBuffer() {
  const raw = readServerEnv('CALENDAR_SECRETS_ENCRYPTION_KEY');
  if (!raw) return null;
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

function encryptSecretValue(plaintext) {
  const raw = (plaintext || '').trim();
  if (!raw) return '';
  const keyBuf = getEncryptionKeyBuffer();
  if (!keyBuf) return raw;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptSecretValue(stored) {
  const raw = (stored || '').trim();
  if (!raw) return '';
  if (!raw.startsWith('enc:v1:')) return raw;
  const keyBuf = getEncryptionKeyBuffer();
  if (!keyBuf) {
    throw new Error('CALENDAR_SECRETS_ENCRYPTION_KEY is required to decrypt stored calendar secrets.');
  }
  const parts = raw.split(':');
  if (parts.length !== 5) return '';
  const iv = Buffer.from(parts[2], 'base64');
  const tag = Buffer.from(parts[3], 'base64');
  const data = Buffer.from(parts[4], 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuf, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

async function supabaseAdminFetch(endpoint, options = {}) {
  const cfg = getSupabaseAdminConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${cfg.serviceRoleKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Supabase room_calendar_secrets error (${res.status}): ${text || res.statusText}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

let dbMigrationAttempted = false;

async function readDbSecretsMap() {
  const rows = await supabaseAdminFetch('room_calendar_secrets?select=room_id,secret_ics_url,sync_enabled,updated_at');
  const map = {};
  for (const row of rows || []) {
    map[row.room_id] = {
      secretIcsUrl: decryptSecretValue(row.secret_ics_url),
      syncEnabled: row.sync_enabled !== undefined ? Boolean(row.sync_enabled) : true,
      updatedAt: row.updated_at || null
    };
  }

  // One-time automatic migration from legacy local file into Supabase if DB table is empty
  if (!dbMigrationAttempted && Object.keys(map).length === 0 && fs.existsSync(SECRETS_FILE_PATH)) {
    dbMigrationAttempted = true;
    const localStore = readSecretsStore();
    const entries = Object.entries(localStore.rooms || {}).filter(([, c]) => Boolean(c?.secretIcsUrl));
    if (entries.length > 0) {
      const payload = entries.map(([roomId, c]) => ({
        room_id: roomId,
        secret_ics_url: encryptSecretValue(c.secretIcsUrl),
        sync_enabled: c.syncEnabled !== undefined ? Boolean(c.syncEnabled) : true,
        updated_at: c.updatedAt || new Date().toISOString()
      }));
      try {
        await supabaseAdminFetch('room_calendar_secrets?on_conflict=room_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates' },
          body: JSON.stringify(payload)
        });
        for (const [roomId, c] of entries) {
          map[roomId] = {
            secretIcsUrl: c.secretIcsUrl,
            syncEnabled: c.syncEnabled !== undefined ? Boolean(c.syncEnabled) : true,
            updatedAt: c.updatedAt || new Date().toISOString()
          };
        }
      } catch (_) {
        // Keep reading cleanly if table hasn't been created yet
      }
    }
  }

  return map;
}

/**
 * Masks a Secret iCal URL so it is never exposed in HTTP responses or browser JS
 */
export function maskSecretIcsUrl(url) {
  const raw = (url || '').trim();
  if (!raw) return '';
  if (/\/private-[^/]+\//i.test(raw)) {
    return raw.replace(/\/private-[^/]+\//i, '/private-••••/');
  }
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}/calendar/ical/.../••••`;
  } catch (_) {
    return 'Configured on server (hidden)';
  }
}

/**
 * Validates room-specific calendar configuration inputs before persisting server-side
 */
export function validateRoomCalendarConfigPayload(payload = {}) {
  const errors = [];
  const roomId = typeof payload.roomId === 'string' ? payload.roomId.trim() : '';
  const secretIcsUrl = typeof payload.secretIcsUrl === 'string' ? payload.secretIcsUrl.trim() : undefined;
  const clearSecretIcsUrl = Boolean(payload.clearSecretIcsUrl);

  if (!roomId) {
    errors.push('Unique roomId is required.');
  }

  if (secretIcsUrl) {
    try {
      const u = new URL(secretIcsUrl);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') {
        errors.push('Secret iCal URL must use http:// or https://.');
      }
      if (!/\.ics(\?.*)?$/i.test(secretIcsUrl) && !secretIcsUrl.includes('/calendar/ical/')) {
        errors.push('iCal URL must be a valid Google Calendar .ics address.');
      }
    } catch (_) {
      errors.push('Secret iCal URL is not a valid URL.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      roomId,
      secretIcsUrl,
      clearSecretIcsUrl,
      syncEnabled: payload.syncEnabled !== undefined ? Boolean(payload.syncEnabled) : undefined
    }
  };
}

/**
 * Reads the protected server-side store from server/.calendar-secrets.json
 */
function readSecretsStore() {
  try {
    if (fs.existsSync(SECRETS_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(SECRETS_FILE_PATH, 'utf8')) || {};
      return {
        syncIntervalSeconds: Number(parsed.syncIntervalSeconds) || 60,
        rooms: parsed.rooms && typeof parsed.rooms === 'object' ? parsed.rooms : {}
      };
    }
  } catch (_) {
    // ignore malformed file and return clean default
  }
  return { syncIntervalSeconds: 60, rooms: {} };
}

function writeSecretsStore(store) {
  const dir = path.dirname(SECRETS_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(SECRETS_FILE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

/**
 * Strips the Secret iCal URL before sending a room's config to the browser
 */
export function toPublicRoomConfigDto(roomId, cfg = {}) {
  const secretIcsUrl = (cfg.secretIcsUrl || '').trim();
  return {
    roomId,
    hasSecretIcsUrl: Boolean(secretIcsUrl),
    secretUrlMasked: maskSecretIcsUrl(secretIcsUrl),
    syncEnabled: cfg.syncEnabled !== undefined ? Boolean(cfg.syncEnabled) : true,
    updatedAt: cfg.updatedAt || null
  };
}

/**
 * Loads all room-specific calendar configurations (masked, never exposing raw Secret iCal URLs)
 */
export async function loadAllRoomCalendarConfigs() {
  const store = readSecretsStore();
  const adminCfg = getSupabaseAdminConfig();
  let roomsMap = store.rooms || {};
  let storageBackend = 'local-file';

  if (adminCfg) {
    try {
      roomsMap = await readDbSecretsMap();
      storageBackend = 'supabase';
    } catch (_) {
      // Fallback to local file if room_calendar_secrets table is not yet created
    }
  }

  const roomsDto = {};
  for (const [roomId, cfg] of Object.entries(roomsMap)) {
    roomsDto[roomId] = toPublicRoomConfigDto(roomId, cfg);
  }
  return {
    syncIntervalSeconds: store.syncIntervalSeconds,
    storageBackend,
    rooms: roomsDto
  };
}

/**
 * Loads a single room's protected server-side configuration by unique roomId
 */
export async function loadRoomCalendarConfig(roomId, roomCode = '') {
  let saved = {};
  const adminCfg = getSupabaseAdminConfig();

  if (adminCfg && roomId) {
    try {
      const rows = await supabaseAdminFetch(
        `room_calendar_secrets?room_id=eq.${encodeURIComponent(roomId)}&select=room_id,secret_ics_url,sync_enabled,updated_at`
      );
      if (Array.isArray(rows) && rows.length > 0) {
        saved = {
          secretIcsUrl: decryptSecretValue(rows[0].secret_ics_url),
          syncEnabled: rows[0].sync_enabled !== undefined ? Boolean(rows[0].sync_enabled) : true,
          updatedAt: rows[0].updated_at || null
        };
      }
    } catch (_) {
      // Fallback to local file if table is not yet created
    }
  }

  if (!saved.secretIcsUrl) {
    const store = readSecretsStore();
    const localSaved = (roomId && store.rooms?.[roomId]) ? store.rooms[roomId] : {};
    if (localSaved.secretIcsUrl || saved.syncEnabled === undefined) {
      saved = { ...localSaved, ...saved };
    }
  }

  // Optional room-specific env var fallback (e.g. GCAL_SECRET_ICS_LPOG_MR1)
  const envKeySuffix = (roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  const envSecret = envKeySuffix ? (readServerEnv(`GCAL_SECRET_ICS_${envKeySuffix}`) || '').trim() : '';

  return {
    roomId,
    secretIcsUrl: (saved.secretIcsUrl || envSecret || '').trim(),
    syncEnabled: saved.syncEnabled !== undefined ? Boolean(saved.syncEnabled) : true
  };
}

/**
 * Validates and saves a single room's independent calendar configuration by unique roomId
 */
export async function saveRoomCalendarConfigServer(payload) {
  const { valid, errors, normalized } = validateRoomCalendarConfigPayload(payload);
  if (!valid) {
    const err = new Error(errors.join(' '));
    err.statusCode = 400;
    throw err;
  }

  const adminCfg = getSupabaseAdminConfig();
  const existing = await loadRoomCalendarConfig(normalized.roomId);

  const nextRoomCfg = {
    secretIcsUrl: normalized.clearSecretIcsUrl
      ? ''
      : normalized.secretIcsUrl !== undefined && normalized.secretIcsUrl !== ''
      ? normalized.secretIcsUrl
      : (existing.secretIcsUrl || ''),
    syncEnabled: normalized.syncEnabled !== undefined
      ? normalized.syncEnabled
      : (existing.syncEnabled !== undefined ? Boolean(existing.syncEnabled) : true),
    updatedAt: new Date().toISOString()
  };

  if (adminCfg) {
    await supabaseAdminFetch('room_calendar_secrets?on_conflict=room_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        room_id: normalized.roomId,
        secret_ics_url: encryptSecretValue(nextRoomCfg.secretIcsUrl),
        sync_enabled: nextRoomCfg.syncEnabled,
        updated_at: nextRoomCfg.updatedAt
      })
    });
    return toPublicRoomConfigDto(normalized.roomId, nextRoomCfg);
  }

  const store = readSecretsStore();
  store.rooms[normalized.roomId] = nextRoomCfg;
  writeSecretsStore(store);

  return toPublicRoomConfigDto(normalized.roomId, nextRoomCfg);
}

/**
 * Deletes a room's server-side calendar config when the room is removed
 */
export async function deleteRoomCalendarConfigServer(roomId) {
  if (!roomId) return;
  const adminCfg = getSupabaseAdminConfig();
  if (adminCfg) {
    try {
      await supabaseAdminFetch(`room_calendar_secrets?room_id=eq.${encodeURIComponent(roomId)}`, {
        method: 'DELETE'
      });
    } catch (_) {
      // ignore if table not yet created
    }
  }
  const store = readSecretsStore();
  if (store.rooms && store.rooms[roomId]) {
    delete store.rooms[roomId];
    writeSecretsStore(store);
  }
}

/**
 * Computes meeting status (Upcoming | On Progress | Completed) and formatted fields
 */
function enrichEventMetadata(ev, roomName, roomCode, nowMs = Date.now()) {
  const startMs = new Date(ev.startTime).getTime();
  const endMs = new Date(ev.endTime).getTime();
  let status = 'Upcoming';
  if (endMs <= nowMs) {
    status = 'Completed';
  } else if (startMs <= nowMs && endMs > nowMs) {
    status = 'On Progress';
  }

  const meetingDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_CALENDAR_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(startMs));

  return {
    ...ev,
    meetingTitle: ev.title,
    companyName: ev.company,
    meetingRoom: roomName || ev.location || roomCode || 'Meeting Room',
    meetingDate,
    status
  };
}

/**
 * Fetches and normalizes events server-side for a SPECIFIC roomId using ONLY that room's credentials
 */
export async function fetchServerCalendarEvents({
  roomId = '',
  targetDate,
  roomCode = '',
  roomName = ''
}) {
  if (!roomId) {
    const err = new Error('roomId is required to fetch room-specific calendar events.');
    err.statusCode = 400;
    throw err;
  }

  const roomConfig = await loadRoomCalendarConfig(roomId, roomCode);
  if (!roomConfig.syncEnabled) {
    return {
      syncEnabled: false,
      events: [],
      message: 'Calendar synchronization is disabled for this room.'
    };
  }

  if (!roomConfig.secretIcsUrl) {
    const err = new Error('No Secret iCal URL configured for this room.');
    err.statusCode = 400;
    throw err;
  }

  const { dayStartMs, dayEndMs } = getTargetDateBounds(targetDate);
  const nowMs = Date.now();

  const sep = roomConfig.secretIcsUrl.includes('?') ? '&' : '?';
  const freshIcsUrl = `${roomConfig.secretIcsUrl}${sep}_cb=${Math.floor(nowMs / 10000)}`;

  const response = await fetch(freshIcsUrl, {
    cache: 'no-store',
    headers: {
      Accept: 'text/calendar, text/plain, */*',
      'Cache-Control': 'no-cache, no-store, max-age=0',
      Pragma: 'no-cache'
    }
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw Object.assign(
        new Error('Google Calendar access denied (401/403). Verify this room\'s Secret iCal URL.'),
        { statusCode: 502 }
      );
    }
    if (response.status === 404) {
      throw Object.assign(
        new Error('Secret iCal feed not found (404). Verify this room\'s Secret iCal URL in Calendar Settings.'),
        { statusCode: 502 }
      );
    }
    throw Object.assign(
      new Error(`Calendar feed returned HTTP ${response.status}.`),
      { statusCode: 502 }
    );
  }

  const text = await response.text();
  if (!text.includes('BEGIN:VCALENDAR')) {
    throw Object.assign(
      new Error('Invalid iCalendar (.ics) response received from Google Calendar.'),
      { statusCode: 502 }
    );
  }

  const matched = parseIcsEvents(text, dayStartMs, dayEndMs).filter(ev => {
    const startMs = new Date(ev.startTime).getTime();
    const endMs = new Date(ev.endTime).getTime();
    return startMs <= dayEndMs && endMs > dayStartMs && doesEventMatchRoom(ev, roomCode, roomName);
  });

  const deduped = new Map();
  for (const ev of matched) {
    const key = `${ev.googleEventId || ev.title}__${ev.startTime}`;
    if (!deduped.has(key)) {
      deduped.set(key, enrichEventMetadata(ev, roomName, roomCode, nowMs));
    }
  }

  const events = Array.from(deduped.values()).sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  return {
    syncEnabled: true,
    events
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 64) {
        reject(new Error('Request body too large.'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

/**
 * Connect/Express-compatible middleware for /api/calendar/*
 */
export async function calendarApiMiddleware(req, res, next) {
  const reqUrl = new URL(req.url || '/', 'http://localhost');
  if (!reqUrl.pathname.startsWith('/api/calendar')) {
    return next ? next() : undefined;
  }

  try {
    // List all per-room calendar configs (masked)
    if (req.method === 'GET' && reqUrl.pathname === '/api/calendar/rooms') {
      const data = await loadAllRoomCalendarConfigs();
      return sendJson(res, 200, { ok: true, ...data });
    }

    // Save/Update a specific room's calendar config by roomId
    if (req.method === 'POST' && reqUrl.pathname.startsWith('/api/calendar/rooms/')) {
      const roomId = decodeURIComponent(reqUrl.pathname.slice('/api/calendar/rooms/'.length));
      const body = await readJsonBody(req);
      const saved = await saveRoomCalendarConfigServer({ ...body, roomId });
      return sendJson(res, 200, { ok: true, room: saved });
    }

    if (req.method === 'POST' && reqUrl.pathname === '/api/calendar/rooms') {
      const body = await readJsonBody(req);
      const saved = await saveRoomCalendarConfigServer(body);
      return sendJson(res, 200, { ok: true, room: saved });
    }

    if (req.method === 'DELETE' && reqUrl.pathname.startsWith('/api/calendar/rooms/')) {
      const roomId = decodeURIComponent(reqUrl.pathname.slice('/api/calendar/rooms/'.length));
      await deleteRoomCalendarConfigServer(roomId);
      return sendJson(res, 200, { ok: true });
    }

    // Save global polling interval only
    if (req.method === 'POST' && reqUrl.pathname === '/api/calendar/settings') {
      const body = await readJsonBody(req);
      const store = readSecretsStore();
      if (body.syncIntervalSeconds !== undefined) {
        const interval = Number(body.syncIntervalSeconds);
        if (Number.isNaN(interval) || interval < 10 || interval > 3600) {
          return sendJson(res, 400, { ok: false, error: 'Sync interval must be between 10 and 3600 seconds.' });
        }
        store.syncIntervalSeconds = interval;
        writeSecretsStore(store);
      }
      return sendJson(res, 200, { ok: true, syncIntervalSeconds: store.syncIntervalSeconds });
    }

    // Fetch events for a specific roomId
    if (req.method === 'GET' && reqUrl.pathname === '/api/calendar/events') {
      const roomId = reqUrl.searchParams.get('roomId') || '';
      const targetDate = reqUrl.searchParams.get('date') || undefined;
      const roomCode = reqUrl.searchParams.get('roomCode') || '';
      const roomName = reqUrl.searchParams.get('roomName') || '';

      const result = await fetchServerCalendarEvents({
        roomId,
        targetDate,
        roomCode,
        roomName
      });
      return sendJson(res, 200, { ok: true, ...result });
    }

    return sendJson(res, 404, { ok: false, error: 'Calendar API endpoint not found.' });
  } catch (err) {
    const status = err.statusCode || 500;
    return sendJson(res, status, { ok: false, error: err.message || 'Server error.' });
  }
}
