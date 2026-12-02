import fs from 'node:fs';
import path from 'node:path';
import {
  parseIcsEvents,
  getTargetDateBounds,
  doesEventMatchRoom,
  resolveGoogleCalendarIcsUrl,
  extractGoogleCalendarId,
  DEFAULT_CALENDAR_TIMEZONE
} from '../src/utils/calendarUtils.js';

const SECRETS_FILE_PATH = path.resolve(process.cwd(), 'server', '.calendar-secrets.json');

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
  const publicCalendarId = typeof payload.publicCalendarId === 'string' ? payload.publicCalendarId.trim() : undefined;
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
        errors.push('Secret iCal URL must be a valid Google Calendar .ics address.');
      }
    } catch (_) {
      errors.push('Secret iCal URL is not a valid URL.');
    }
  }

  if (publicCalendarId) {
    const isUrl = publicCalendarId.startsWith('http://') || publicCalendarId.startsWith('https://');
    if (isUrl) {
      const extracted = extractGoogleCalendarId(publicCalendarId);
      if (!extracted) {
        errors.push('Public Calendar URL must include a valid Google Calendar ID.');
      }
    } else if (publicCalendarId !== 'primary' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(publicCalendarId)) {
      errors.push('Public Calendar ID must be "primary", an email/group ID (...@group.calendar.google.com), or a valid Calendar URL.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      roomId,
      secretIcsUrl,
      clearSecretIcsUrl,
      publicCalendarId,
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
    publicCalendarId: (cfg.publicCalendarId || '').trim(),
    syncEnabled: cfg.syncEnabled !== undefined ? Boolean(cfg.syncEnabled) : true,
    updatedAt: cfg.updatedAt || null
  };
}

/**
 * Loads all room-specific calendar configurations (masked, never exposing raw Secret iCal URLs)
 */
export function loadAllRoomCalendarConfigs() {
  const store = readSecretsStore();
  const roomsDto = {};
  for (const [roomId, cfg] of Object.entries(store.rooms || {})) {
    roomsDto[roomId] = toPublicRoomConfigDto(roomId, cfg);
  }
  return {
    syncIntervalSeconds: store.syncIntervalSeconds,
    rooms: roomsDto
  };
}

/**
 * Loads a single room's protected server-side configuration by unique roomId
 */
export function loadRoomCalendarConfig(roomId, roomCode = '') {
  const store = readSecretsStore();
  const saved = (roomId && store.rooms?.[roomId]) ? store.rooms[roomId] : {};

  // Optional room-specific env var fallback (e.g. GCAL_SECRET_ICS_LPOG_MR1)
  const envKeySuffix = (roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  const envSecret = envKeySuffix ? (process.env[`GCAL_SECRET_ICS_${envKeySuffix}`] || '').trim() : '';
  const envPublic = envKeySuffix ? (process.env[`GCAL_PUBLIC_CALENDAR_ID_${envKeySuffix}`] || '').trim() : '';

  return {
    roomId,
    secretIcsUrl: (saved.secretIcsUrl || envSecret || '').trim(),
    publicCalendarId: (saved.publicCalendarId || envPublic || '').trim(),
    syncEnabled: saved.syncEnabled !== undefined ? Boolean(saved.syncEnabled) : true
  };
}

/**
 * Validates and saves a single room's independent calendar configuration by unique roomId
 */
export function saveRoomCalendarConfigServer(payload) {
  const { valid, errors, normalized } = validateRoomCalendarConfigPayload(payload);
  if (!valid) {
    const err = new Error(errors.join(' '));
    err.statusCode = 400;
    throw err;
  }

  const store = readSecretsStore();
  const existing = store.rooms[normalized.roomId] || {};

  const nextRoomCfg = {
    secretIcsUrl: normalized.clearSecretIcsUrl
      ? ''
      : normalized.secretIcsUrl !== undefined && normalized.secretIcsUrl !== ''
      ? normalized.secretIcsUrl
      : (existing.secretIcsUrl || ''),
    publicCalendarId: normalized.publicCalendarId !== undefined
      ? normalized.publicCalendarId
      : (existing.publicCalendarId || ''),
    syncEnabled: normalized.syncEnabled !== undefined
      ? normalized.syncEnabled
      : (existing.syncEnabled !== undefined ? Boolean(existing.syncEnabled) : true),
    updatedAt: new Date().toISOString()
  };

  store.rooms[normalized.roomId] = nextRoomCfg;
  writeSecretsStore(store);

  return toPublicRoomConfigDto(normalized.roomId, nextRoomCfg);
}

/**
 * Deletes a room's server-side calendar config when the room is removed
 */
export function deleteRoomCalendarConfigServer(roomId) {
  if (!roomId) return;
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
  roomName = '',
  publicCalendarId = ''
}) {
  if (!roomId) {
    const err = new Error('roomId is required to fetch room-specific calendar events.');
    err.statusCode = 400;
    throw err;
  }

  const roomConfig = loadRoomCalendarConfig(roomId, roomCode);
  if (!roomConfig.syncEnabled) {
    return {
      syncEnabled: false,
      events: [],
      message: 'Calendar synchronization is disabled for this room.'
    };
  }

  const sources = [];
  if (roomConfig.secretIcsUrl) {
    sources.push(roomConfig.secretIcsUrl);
  }
  const effectivePublicId = (publicCalendarId || roomConfig.publicCalendarId || '').trim();
  if (effectivePublicId) {
    sources.push(effectivePublicId);
  }

  if (sources.length === 0) {
    const err = new Error('No Secret iCal URL or Public Calendar ID configured for this room.');
    err.statusCode = 400;
    throw err;
  }

  const { dayStartMs, dayEndMs } = getTargetDateBounds(targetDate);
  const nowMs = Date.now();

  const settled = await Promise.allSettled(
    sources.map(async (source) => {
      const icsUrl = resolveGoogleCalendarIcsUrl(source);
      const response = await fetch(icsUrl, {
        headers: { Accept: 'text/calendar, text/plain, */*' }
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Google Calendar access denied (401/403). Check calendar sharing or Secret iCal URL.');
        }
        if (response.status === 404) {
          throw new Error('Calendar feed not found or private (404). Verify this room\'s Secret iCal URL or Public Calendar ID.');
        }
        throw new Error(`Calendar feed returned HTTP ${response.status}.`);
      }

      const text = await response.text();
      if (!text.includes('BEGIN:VCALENDAR')) {
        throw new Error('Invalid iCalendar (.ics) response received from Google Calendar.');
      }

      return parseIcsEvents(text, dayStartMs, dayEndMs).filter(ev => {
        const startMs = new Date(ev.startTime).getTime();
        const endMs = new Date(ev.endTime).getTime();
        return startMs <= dayEndMs && endMs > dayStartMs && doesEventMatchRoom(ev, roomCode, roomName);
      });
    })
  );

  const fulfilled = settled.filter(r => r.status === 'fulfilled').map(r => r.value);
  const rejected = settled.filter(r => r.status === 'rejected').map(r => r.reason?.message || 'Failed to sync calendar.');

  if (fulfilled.length === 0 && rejected.length > 0) {
    const err = new Error(rejected[0]);
    err.statusCode = 502;
    throw err;
  }

  const deduped = new Map();
  for (const list of fulfilled) {
    for (const ev of list) {
      const key = `${ev.googleEventId || ev.title}__${ev.startTime}`;
      if (!deduped.has(key)) {
        deduped.set(key, enrichEventMetadata(ev, roomName, roomCode, nowMs));
      }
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
      const data = loadAllRoomCalendarConfigs();
      return sendJson(res, 200, { ok: true, ...data });
    }

    // Save/Update a specific room's calendar config by roomId
    if (req.method === 'POST' && reqUrl.pathname.startsWith('/api/calendar/rooms/')) {
      const roomId = decodeURIComponent(reqUrl.pathname.slice('/api/calendar/rooms/'.length));
      const body = await readJsonBody(req);
      const saved = saveRoomCalendarConfigServer({ ...body, roomId });
      return sendJson(res, 200, { ok: true, room: saved });
    }

    if (req.method === 'POST' && reqUrl.pathname === '/api/calendar/rooms') {
      const body = await readJsonBody(req);
      const saved = saveRoomCalendarConfigServer(body);
      return sendJson(res, 200, { ok: true, room: saved });
    }

    if (req.method === 'DELETE' && reqUrl.pathname.startsWith('/api/calendar/rooms/')) {
      const roomId = decodeURIComponent(reqUrl.pathname.slice('/api/calendar/rooms/'.length));
      deleteRoomCalendarConfigServer(roomId);
      return sendJson(res, 200, { ok: true });
    }

    // Save global polling interval only
    if (req.method === 'POST' && reqUrl.pathname === '/api/calendar/settings') {
      const body = await readJsonBody(req);
      const store = readSecretsStore();
      if (body.syncIntervalSeconds !== undefined) {
        const interval = Number(body.syncIntervalSeconds);
        if (Number.isNaN(interval) || interval < 15 || interval > 3600) {
          return sendJson(res, 400, { ok: false, error: 'Sync interval must be between 15 and 3600 seconds.' });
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
      const publicCalendarId = reqUrl.searchParams.get('publicCalendarId') || '';

      const result = await fetchServerCalendarEvents({
        roomId,
        targetDate,
        roomCode,
        roomName,
        publicCalendarId
      });
      return sendJson(res, 200, { ok: true, ...result });
    }

    return sendJson(res, 404, { ok: false, error: 'Calendar API endpoint not found.' });
  } catch (err) {
    const status = err.statusCode || 500;
    return sendJson(res, status, { ok: false, error: err.message || 'Server error.' });
  }
}
