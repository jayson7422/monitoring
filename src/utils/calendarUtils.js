// Utilities for fetching and parsing Google Calendar IDs, Public URLs, and iCal (.ics) feeds

export const DEFAULT_CALENDAR_TIMEZONE = 'Asia/Manila';

/**
 * Returns local YYYY-MM-DD string for a Date object
 */
export function toLocalDateString(date = new Date()) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date at 00:00:00
 */
export function parseLocalDateString(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

/**
 * Computes [dayStartMs, dayEndMs] in Asia/Manila (UTC+8) for a YYYY-MM-DD string or Date
 */
export function getTargetDateBounds(targetDate) {
  const dateStr = typeof targetDate === 'string'
    ? targetDate.trim()
    : toLocalDateString(targetDate || new Date());

  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const dayStartMs = new Date(`${dateStr}T00:00:00+08:00`).getTime();
    const dayEndMs = new Date(`${dateStr}T23:59:59.999+08:00`).getTime();
    if (!Number.isNaN(dayStartMs) && !Number.isNaN(dayEndMs)) {
      return { dateStr, dayStartMs, dayEndMs };
    }
  }

  const base = parseLocalDateString(dateStr);
  return {
    dateStr,
    dayStartMs: new Date(base).setHours(0, 0, 0, 0),
    dayEndMs: new Date(base).setHours(23, 59, 59, 999)
  };
}

/**
 * Splits a room's googleCalendarUrl field into an array of one or more URLs / Calendar IDs
 * (supports multiple entries separated by newlines or commas for combined rooms)
 */
export function parseCalendarUrlList(input) {
  return (input || '')
    .split(/[\n,]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

/**
 * Extracts and normalizes a Google Calendar ID from a raw Calendar ID or Google Calendar URL.
 * Returns null if the input is a non-Google URL that does not carry a Calendar ID.
 */
export function extractGoogleCalendarId(input) {
  const raw = (input || '').trim().replace(/^<|>$/g, '').trim();
  if (!raw) return null;

  if (!raw.startsWith('http://') && !raw.startsWith('https://')) {
    return raw;
  }

  const icalMatch = raw.match(/\/calendar\/ical\/([^/]+)\//i);
  if (icalMatch && icalMatch[1]) {
    try {
      return decodeURIComponent(icalMatch[1]).trim();
    } catch (_) {
      return icalMatch[1].trim();
    }
  }

  try {
    const parsed = new URL(raw);
    const src = parsed.searchParams.get('src') || parsed.searchParams.get('cid');
    if (src) {
      const cleaned = src.trim();
      if (!cleaned.includes('@') && typeof atob === 'function') {
        try {
          const decoded = atob(cleaned);
          if (decoded.includes('@')) return decoded.trim();
        } catch (_) {}
      }
      return cleaned;
    }
  } catch (_) {
    // ignore invalid URL
  }

  return null;
}

/**
 * Returns true if the input is a Google Calendar Secret iCal URL (/private-<token>/basic.ics)
 */
function isSecretIcalUrl(input) {
  return /\/calendar\/ical\/[^/]+\/private-[^/]+\//i.test((input || '').trim());
}

/**
 * Normalizes any Google Calendar Public URL, Embed URL, iCal URL, or Calendar ID
 * into a direct .ics feed URL.
 */
export function resolveGoogleCalendarIcsUrl(input) {
  const raw = (input || '').trim().replace(/^<|>$/g, '').trim();
  if (!raw) return '';

  if (/\.ics(\?.*)?$/i.test(raw) || raw.includes('/calendar/ical/')) {
    return raw;
  }

  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    const extracted = extractGoogleCalendarId(raw);
    if (extracted) {
      return `https://calendar.google.com/calendar/ical/${encodeURIComponent(extracted)}/public/basic.ics`;
    }
    return raw;
  }

  return `https://calendar.google.com/calendar/ical/${encodeURIComponent(raw)}/public/basic.ics`;
}

/**
 * Converts a calendar.google.com URL to use the Vite dev/preview proxy (/gcal-proxy) to avoid CORS
 */
function toProxiedUrl(url) {
  if (url.startsWith('https://calendar.google.com/')) {
    return url.replace('https://calendar.google.com', '/gcal-proxy');
  }
  if (url.startsWith('http://calendar.google.com/')) {
    return url.replace('http://calendar.google.com', '/gcal-proxy');
  }
  return url;
}

/**
 * Returns a browser-viewable Google Calendar URL from a Public URL / .ics URL / Calendar ID
 */
export function getGoogleCalendarViewUrl(calendarUrl) {
  const first = parseCalendarUrlList(calendarUrl)[0] || '';
  const raw = first.trim();
  if (!raw) return 'https://calendar.google.com';

  if (raw.includes('/calendar/embed')) {
    return raw;
  }

  const icalMatch = raw.match(/\/calendar\/ical\/([^/]+)\//);
  if (icalMatch && icalMatch[1]) {
    return `https://calendar.google.com/calendar/embed?src=${icalMatch[1]}`;
  }

  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }

  return `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(raw)}`;
}

/**
 * Unescapes iCalendar text values
 */
function unescapeIcsText(text) {
  return (text || '')
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

/**
 * Computes a UTC Date representing the given wall-clock components in an IANA time zone
 */
function zonedWallClockToDate(y, m, d, hh, mm, ss, timeZone) {
  const approxUtcMs = Date.UTC(y, m, d, hh, mm, ss);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(new Date(approxUtcMs));

  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const tzWallMs = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  const offsetMs = tzWallMs - approxUtcMs;
  return new Date(approxUtcMs - offsetMs);
}

/**
 * Parses an iCalendar DTSTART / DTEND / EXDATE / UNTIL value into a Date
 */
function parseIcsDateValue(value, paramsPart = '', defaultTimeZone = DEFAULT_CALENDAR_TIMEZONE) {
  const clean = (value || '').trim();
  if (!clean) return null;

  if (/^\d{8}$/.test(clean)) {
    const y = Number(clean.slice(0, 4));
    const m = Number(clean.slice(4, 6)) - 1;
    const d = Number(clean.slice(6, 8));
    return zonedWallClockToDate(y, m, d, 0, 0, 0, defaultTimeZone || DEFAULT_CALENDAR_TIMEZONE);
  }

  const match = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!match) {
    const fallback = new Date(clean);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }

  const [, yStr, mStr, dStr, hhStr, mmStr, ssStr, isUtc] = match;
  const y = Number(yStr);
  const m = Number(mStr) - 1;
  const d = Number(dStr);
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  const ss = Number(ssStr);

  if (isUtc === 'Z') {
    return new Date(Date.UTC(y, m, d, hh, mm, ss));
  }

  const tzMatch = paramsPart.match(/TZID=([^;:]+)/i);
  const tz = (tzMatch && tzMatch[1] ? tzMatch[1].replace(/^"|"$/g, '') : defaultTimeZone).trim();
  if (tz) {
    try {
      return zonedWallClockToDate(y, m, d, hh, mm, ss, tz);
    } catch (_) {
      // Fallback to local if TZID is unknown
    }
  }

  return new Date(y, m, d, hh, mm, ss);
}

const ICS_WEEKDAY_MAP = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

/**
 * Expands an RFC 5545 RRULE into occurrence start Dates within [rangeStartMs, rangeEndMs]
 */
function expandRRuleOccurrences(baseStart, rruleStr, rangeStartMs, rangeEndMs, exdateSet, overrideSet) {
  const parts = {};
  for (const token of (rruleStr || '').split(';')) {
    const eq = token.indexOf('=');
    if (eq > 0) {
      parts[token.slice(0, eq).toUpperCase()] = token.slice(eq + 1).toUpperCase();
    }
  }

  const freq = parts.FREQ;
  if (!freq) return [baseStart];

  const interval = Math.max(1, Number(parts.INTERVAL) || 1);
  const count = parts.COUNT ? Number(parts.COUNT) : Infinity;
  const untilMs = parts.UNTIL ? (parseIcsDateValue(parts.UNTIL)?.getTime() ?? Infinity) : Infinity;
  const effectiveEndMs = Math.min(rangeEndMs, untilMs);

  const byDayTokens = parts.BYDAY ? parts.BYDAY.split(',').filter(Boolean) : null;
  const byMonthDays = parts.BYMONTHDAY ? parts.BYMONTHDAY.split(',').map(Number).filter(n => !Number.isNaN(n)) : null;
  const byMonths = parts.BYMONTH ? parts.BYMONTH.split(',').map(Number).filter(n => !Number.isNaN(n)) : null;

  const results = [];
  const baseH = baseStart.getHours();
  const baseM = baseStart.getMinutes();
  const baseS = baseStart.getSeconds();
  const baseMs = baseStart.getMilliseconds();

  const tryPush = (candidate) => {
    const ms = candidate.getTime();
    if (ms < baseStart.getTime() || ms > effectiveEndMs) return;
    if (exdateSet.has(ms) || overrideSet.has(ms)) return;
    if (ms >= rangeStartMs) {
      results.push(candidate);
    }
  };

  let emittedTotal = 0;
  let step = 0;
  const MAX_STEPS = 2500;

  if (freq === 'DAILY') {
    while (step < MAX_STEPS && emittedTotal < count) {
      const d = new Date(baseStart);
      d.setDate(d.getDate() + step * interval);
      d.setHours(baseH, baseM, baseS, baseMs);
      if (d.getTime() > effectiveEndMs) break;
      const dayCode = Object.keys(ICS_WEEKDAY_MAP).find(k => ICS_WEEKDAY_MAP[k] === d.getDay());
      const matchesDay = !byDayTokens || byDayTokens.some(t => t.endsWith(dayCode));
      if (matchesDay) {
        emittedTotal += 1;
        tryPush(d);
      }
      step += 1;
    }
    return results;
  }

  if (freq === 'WEEKLY') {
    const targetWeekdays = byDayTokens
      ? byDayTokens.map(t => ICS_WEEKDAY_MAP[t.slice(-2)]).filter(v => v !== undefined).sort((a, b) => a - b)
      : [baseStart.getDay()];

    const week0 = new Date(baseStart);
    week0.setDate(week0.getDate() - week0.getDay());
    week0.setHours(baseH, baseM, baseS, baseMs);

    while (step < MAX_STEPS && emittedTotal < count) {
      const weekStart = new Date(week0);
      weekStart.setDate(week0.getDate() + step * interval * 7);
      if (weekStart.getTime() > effectiveEndMs) break;

      for (const wd of targetWeekdays) {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + wd);
        d.setHours(baseH, baseM, baseS, baseMs);
        if (d.getTime() < baseStart.getTime()) continue;
        if (d.getTime() > effectiveEndMs || emittedTotal >= count) break;
        emittedTotal += 1;
        tryPush(d);
      }
      step += 1;
    }
    return results;
  }

  if (freq === 'MONTHLY') {
    while (step < MAX_STEPS && emittedTotal < count) {
      const cursor = new Date(baseStart.getFullYear(), baseStart.getMonth() + step * interval, 1, baseH, baseM, baseS, baseMs);
      if (cursor.getTime() > effectiveEndMs) break;

      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const candidates = [];

      if (byMonthDays && byMonthDays.length > 0) {
        for (const md of byMonthDays) {
          const dayNum = md > 0 ? md : daysInMonth + md + 1;
          if (dayNum >= 1 && dayNum <= daysInMonth) {
            candidates.push(new Date(year, month, dayNum, baseH, baseM, baseS, baseMs));
          }
        }
      } else if (byDayTokens && byDayTokens.length > 0) {
        for (const token of byDayTokens) {
          const m = token.match(/^(-?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/);
          if (!m) continue;
          const nth = m[1] ? Number(m[1]) : null;
          const wd = ICS_WEEKDAY_MAP[m[2]];
          const matchingDays = [];
          for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
            const d = new Date(year, month, dayNum, baseH, baseM, baseS, baseMs);
            if (d.getDay() === wd) matchingDays.push(d);
          }
          if (nth === null) {
            candidates.push(...matchingDays);
          } else if (nth > 0 && matchingDays[nth - 1]) {
            candidates.push(matchingDays[nth - 1]);
          } else if (nth < 0 && matchingDays[matchingDays.length + nth]) {
            candidates.push(matchingDays[matchingDays.length + nth]);
          }
        }
      } else {
        const dayNum = baseStart.getDate();
        if (dayNum <= daysInMonth) {
          candidates.push(new Date(year, month, dayNum, baseH, baseM, baseS, baseMs));
        }
      }

      candidates.sort((a, b) => a.getTime() - b.getTime());
      for (const d of candidates) {
        if (d.getTime() < baseStart.getTime()) continue;
        if (d.getTime() > effectiveEndMs || emittedTotal >= count) break;
        emittedTotal += 1;
        tryPush(d);
      }
      step += 1;
    }
    return results;
  }

  if (freq === 'YEARLY') {
    while (step < MAX_STEPS && emittedTotal < count) {
      const targetYear = baseStart.getFullYear() + step * interval;
      const months = byMonths && byMonths.length > 0 ? byMonths.map(m => m - 1) : [baseStart.getMonth()];
      for (const month of months) {
        const daysInMonth = new Date(targetYear, month + 1, 0).getDate();
        const dayNum = baseStart.getDate();
        if (dayNum <= daysInMonth) {
          const d = new Date(targetYear, month, dayNum, baseH, baseM, baseS, baseMs);
          if (d.getTime() >= baseStart.getTime() && d.getTime() <= effectiveEndMs && emittedTotal < count) {
            emittedTotal += 1;
            tryPush(d);
          }
        }
      }
      if (new Date(targetYear + 1, 0, 1).getTime() > effectiveEndMs) break;
      step += 1;
    }
    return results;
  }

  return [baseStart];
}

const ROOM_ALIAS_PATTERNS = {
  'LPOG-MR2': /\b(mr\s*2|meeting\s*room\s*2|lpog-mr2)\b/i,
  'LPOG-MR1': /\b(mr\s*1|meeting\s*room\s*1|lpog-mr1)\b/i,
  'LP1-RR': /\b(rocket\s*room|lp1-rr)\b/i,
  'LP3-A1': /\b(astra\s*1|lp3-a1)\b/i,
  'LP3-A2': /\b(astra\s*2|lp3-a2)\b/i
};

/**
 * Checks whether an event belongs to a specific room (supports room aliases & prevents cross-room bleed on shared feeds)
 */
export function doesEventMatchRoom(ev, roomCode = '', roomName = '') {
  const code = (roomCode || '').trim().toUpperCase();
  if (!code || code.includes('COMB')) return true;

  const titleAndLoc = `${ev.title || ''} ${ev.location || ''}`;
  const fullText = `${titleAndLoc} ${ev.notes || ''}`;
  const ownPattern = ROOM_ALIAS_PATTERNS[code];

  if (ownPattern && ownPattern.test(fullText)) {
    return true;
  }
  if (roomName && titleAndLoc.toLowerCase().includes(roomName.toLowerCase())) {
    return true;
  }

  for (const [otherCode, otherPattern] of Object.entries(ROOM_ALIAS_PATTERNS)) {
    if (otherCode !== code && otherPattern.test(titleAndLoc)) {
      return false;
    }
  }

  return true;
}

/**
 * Normalizes a booking title into a company/client label
 */
function extractCompanyLabel(summary, organizerName) {
  if (!summary) return organizerName || 'Reserved Session';
  if (summary.includes(' - ')) {
    return summary.split(' - ')[0].trim();
  }
  if (summary.includes(':')) {
    const afterColon = summary.split(':').slice(1).join(':').replace(/\[.*?\]/g, '').trim();
    if (afterColon) return afterColon;
  }
  return organizerName || summary;
}

/**
 * Parses raw .ics iCalendar text into normalized booking objects (with RRULE, EXDATE, and TZID support)
 */
export function parseIcsEvents(icsText, rangeStartMs = null, rangeEndMs = null) {
  const unfolded = (icsText || '').replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  let calendarTimeZone = DEFAULT_CALENDAR_TIMEZONE;
  const rawEvents = [];
  let current = null;

  for (const line of lines) {
    if (!current && line.toUpperCase().startsWith('X-WR-TIMEZONE:')) {
      calendarTimeZone = line.slice('X-WR-TIMEZONE:'.length).trim() || DEFAULT_CALENDAR_TIMEZONE;
      continue;
    }

    if (line === 'BEGIN:VEVENT') {
      current = { attendeesCount: 0, exdates: [] };
      continue;
    }

    if (line === 'END:VEVENT') {
      if (current && current.status !== 'CANCELLED' && current.startDate) {
        rawEvents.push(current);
      }
      current = null;
      continue;
    }

    if (!current) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const keyPart = line.slice(0, colonIdx);
    const valuePart = line.slice(colonIdx + 1);
    const semiIdx = keyPart.indexOf(';');
    const propName = (semiIdx === -1 ? keyPart : keyPart.slice(0, semiIdx)).toUpperCase();
    const paramsPart = semiIdx === -1 ? '' : keyPart.slice(semiIdx + 1);

    switch (propName) {
      case 'UID':
        current.uid = valuePart.trim();
        break;
      case 'SUMMARY':
        current.summary = unescapeIcsText(valuePart);
        break;
      case 'DESCRIPTION':
        current.description = unescapeIcsText(valuePart);
        break;
      case 'LOCATION':
        current.location = unescapeIcsText(valuePart);
        break;
      case 'STATUS':
        current.status = valuePart.trim().toUpperCase();
        break;
      case 'DTSTART':
        current.startDate = parseIcsDateValue(valuePart, paramsPart, calendarTimeZone);
        break;
      case 'DTEND':
        current.endDate = parseIcsDateValue(valuePart, paramsPart, calendarTimeZone);
        break;
      case 'RRULE':
        current.rrule = valuePart.trim();
        break;
      case 'EXDATE':
        for (const item of valuePart.split(',')) {
          const ex = parseIcsDateValue(item, paramsPart, calendarTimeZone);
          if (ex) current.exdates.push(ex.getTime());
        }
        break;
      case 'RECURRENCE-ID':
        current.recurrenceIdDate = parseIcsDateValue(valuePart, paramsPart, calendarTimeZone);
        break;
      case 'ATTENDEE':
        current.attendeesCount += 1;
        break;
      case 'ORGANIZER': {
        const cnMatch = paramsPart.match(/CN=([^;:]+)/i);
        if (cnMatch) {
          current.organizerName = unescapeIcsText(cnMatch[1].replace(/^"|"$/g, ''));
        }
        const mailto = valuePart.replace(/^mailto:/i, '').trim();
        if (mailto) {
          current.organizerEmail = mailto;
        }
        break;
      }
      default:
        break;
    }
  }

  const overridesByUid = new Map();
  for (const ev of rawEvents) {
    if (ev.uid && ev.recurrenceIdDate) {
      if (!overridesByUid.has(ev.uid)) overridesByUid.set(ev.uid, new Set());
      overridesByUid.get(ev.uid).add(ev.recurrenceIdDate.getTime());
    }
  }

  const events = [];
  const defaultEndMs = rangeEndMs ?? (Date.now() + 7 * 24 * 60 * 60 * 1000);
  const defaultStartMs = rangeStartMs ?? (Date.now() - 24 * 60 * 60 * 1000);

  for (const ev of rawEvents) {
    const durationMs = ev.endDate
      ? Math.max(60 * 1000, ev.endDate.getTime() - ev.startDate.getTime())
      : 60 * 60 * 1000;

    const summary = ev.summary || 'Reserved Session';
    const company = extractCompanyLabel(summary, ev.organizerName);
    const exdateSet = new Set(ev.exdates || []);
    const overrideSet = (ev.uid && overridesByUid.get(ev.uid)) || new Set();

    const occurrenceStarts = ev.rrule
      ? expandRRuleOccurrences(ev.startDate, ev.rrule, defaultStartMs - durationMs, defaultEndMs, exdateSet, overrideSet)
      : [ev.startDate];

    for (const occStart of occurrenceStarts) {
      const occEnd = new Date(occStart.getTime() + durationMs);
      events.push({
        id: ev.uid ? `${ev.uid}__${occStart.getTime()}` : `ics-${occStart.getTime()}-${events.length}`,
        googleEventId: ev.uid || '',
        googleCalendarSynced: true,
        htmlLink: null,
        company,
        title: summary,
        location: ev.location || '',
        organizer: ev.organizerName || ev.organizerEmail || 'Calendar Host',
        organizerRole: 'Google Calendar',
        organizerEmail: ev.organizerEmail || '',
        attendees: Math.max(1, ev.attendeesCount),
        startTime: occStart.toISOString(),
        endTime: occEnd.toISOString(),
        notes: (ev.description || '').slice(0, 220),
        extendedCount: 0,
        isStarted: true
      });
    }
  }

  return events.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

/**
 * Fetches events from Google Calendar REST API v3 using a Calendar ID and API key
 */
async function fetchEventsViaGoogleApi({ calendarId, dayStartMs, dayEndMs, apiKey }) {
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: new Date(dayStartMs).toISOString(),
    timeMax: new Date(dayEndMs).toISOString(),
    timeZone: DEFAULT_CALENDAR_TIMEZONE,
    maxResults: '250',
    key: apiKey
  });

  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Google Calendar API access denied (401/403). Check VITE_GOOGLE_CALENDAR_API_KEY permissions or use a Secret iCal (.ics) URL.');
    }
    if (response.status === 404) {
      throw new Error(`Calendar ID "${calendarId}" not found or private (404). Share the calendar publicly, paste its Secret iCal (.ics) URL, or check VITE_GOOGLE_CALENDAR_API_KEY.`);
    }
    throw new Error(`Google Calendar API error (HTTP ${response.status})`);
  }

  const data = await response.json();
  const items = Array.isArray(data.items) ? data.items : [];

  return items
    .filter(item => item.status !== 'cancelled' && (item.start?.dateTime || item.start?.date))
    .map((item, idx) => {
      const startIso = item.start.dateTime || `${item.start.date}T00:00:00+08:00`;
      const endIso = item.end?.dateTime || (item.end?.date ? `${item.end.date}T00:00:00+08:00` : new Date(new Date(startIso).getTime() + 60 * 60 * 1000).toISOString());
      const summary = item.summary || 'Reserved Session';
      const organizerName = item.organizer?.displayName || item.organizer?.email || 'Calendar Host';

      return {
        id: item.id || `gapi-${idx}-${startIso}`,
        googleEventId: item.id || '',
        googleCalendarSynced: true,
        htmlLink: item.htmlLink || null,
        company: extractCompanyLabel(summary, item.organizer?.displayName),
        title: summary,
        location: item.location || '',
        organizer: organizerName,
        organizerRole: 'Google Calendar API',
        organizerEmail: item.organizer?.email || '',
        attendees: Math.max(1, Array.isArray(item.attendees) ? item.attendees.length : 1),
        startTime: new Date(startIso).toISOString(),
        endTime: new Date(endIso).toISOString(),
        notes: (item.description || '').slice(0, 220),
        extendedCount: 0,
        isStarted: true
      };
    });
}

/**
 * Fetches events from an iCal (.ics) URL with clear setup guidance on 401/403/404
 */
async function fetchEventsViaIcs({ singleEntry, dayStartMs, dayEndMs }) {
  const icsUrl = resolveGoogleCalendarIcsUrl(singleEntry);
  const fetchUrl = toProxiedUrl(icsUrl);
  const response = await fetch(fetchUrl, {
    headers: {
      Accept: 'text/calendar, text/plain, */*'
    }
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Calendar access denied (401/403). Enable "Make available to public", paste the Secret iCal (.ics) URL, or configure VITE_GOOGLE_CALENDAR_API_KEY.');
    }
    if (response.status === 404) {
      throw new Error('Calendar not found or private (404). Enable "Make available to public" in Google Calendar settings, paste its Secret iCal (.ics) URL, or set VITE_GOOGLE_CALENDAR_API_KEY.');
    }
    throw new Error(`HTTP ${response.status} while fetching calendar`);
  }

  const text = await response.text();
  if (!text.includes('BEGIN:VCALENDAR')) {
    throw new Error('Invalid calendar response. Ensure the entry is a valid Google Calendar ID, Public URL, or .ics link.');
  }

  return parseIcsEvents(text, dayStartMs, dayEndMs);
}

/**
 * Fetches all per-room calendar configs (masked, never exposing Secret iCal URLs)
 */
export async function fetchAllRoomCalendarConfigs() {
  const response = await fetch('/api/calendar/rooms');
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'Failed to load room calendar configs.');
  }
  return {
    syncIntervalSeconds: data.syncIntervalSeconds || 60,
    rooms: data.rooms || {}
  };
}

/**
 * Validates and saves a specific room's calendar config on the server by unique roomId
 */
export async function saveRoomCalendarConfig(roomId, payload) {
  const response = await fetch(`/api/calendar/rooms/${encodeURIComponent(roomId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'Failed to save room calendar settings.');
  }
  return data.room;
}

/**
 * Deletes a room's server-side calendar config
 */
export async function deleteRoomCalendarConfig(roomId) {
  if (!roomId) return;
  await fetch(`/api/calendar/rooms/${encodeURIComponent(roomId)}`, { method: 'DELETE' }).catch(() => {});
}

/**
 * Saves global polling interval on the server
 */
export async function saveServerSyncInterval(syncIntervalSeconds) {
  const response = await fetch('/api/calendar/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ syncIntervalSeconds })
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'Failed to save sync interval.');
  }
  return data;
}

/**
 * Fetches synchronized events for a SPECIFIC roomId from the protected backend /api/calendar/events endpoint
 */
export async function fetchServerCalendarEvents({ roomId, targetDate, roomCode = '', roomName = '', publicCalendarId = '' }) {
  const params = new URLSearchParams();
  if (roomId) params.set('roomId', roomId);
  if (targetDate) params.set('date', typeof targetDate === 'string' ? targetDate : toLocalDateString(targetDate));
  if (roomCode) params.set('roomCode', roomCode);
  if (roomName) params.set('roomName', roomName);
  if (publicCalendarId) params.set('publicCalendarId', publicCalendarId);

  const response = await fetch(`/api/calendar/events?${params.toString()}`);
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.error || 'Failed to fetch events from Calendar API.');
  }
  return data;
}

/**
 * Fetches all events for a single room on a specific date using ONLY that room's own calendar config
 */
export async function fetchRoomCalendarEvents({
  roomId = '',
  calendarUrl = '',
  targetDate,
  roomCode = '',
  roomName = '',
  hasServerSecret = false
}) {
  if (hasServerSecret && roomId) {
    const serverRes = await fetchServerCalendarEvents({
      roomId,
      targetDate,
      roomCode,
      roomName,
      publicCalendarId: calendarUrl
    });
    return serverRes.events || [];
  }

  const entries = parseCalendarUrlList(calendarUrl);
  if (entries.length === 0) {
    throw new Error('No Google Calendar ID or URL configured for this room.');
  }

  const { dayStartMs, dayEndMs } = getTargetDateBounds(targetDate);
  const apiKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_CALENDAR_API_KEY)
    ? String(import.meta.env.VITE_GOOGLE_CALENDAR_API_KEY).trim()
    : '';

  const settled = await Promise.allSettled(
    entries.map(async (singleEntry) => {
      const calendarId = extractGoogleCalendarId(singleEntry);
      let rawEvents = [];

      if (apiKey && calendarId && !isSecretIcalUrl(singleEntry)) {
        try {
          rawEvents = await fetchEventsViaGoogleApi({
            calendarId,
            dayStartMs,
            dayEndMs,
            apiKey
          });
        } catch (apiErr) {
          if (/\.ics(\?.*)?$/i.test(singleEntry) || singleEntry.includes('/calendar/ical/')) {
            rawEvents = await fetchEventsViaIcs({ singleEntry, dayStartMs, dayEndMs });
          } else {
            throw apiErr;
          }
        }
      } else {
        if (calendarId === 'primary') {
          throw new Error('Calendar ID "primary" requires Google Calendar API credentials (VITE_GOOGLE_CALENDAR_API_KEY) or a Secret iCal (.ics) URL.');
        }
        rawEvents = await fetchEventsViaIcs({ singleEntry, dayStartMs, dayEndMs });
      }

      return rawEvents.filter(ev => {
        const startMs = new Date(ev.startTime).getTime();
        const endMs = new Date(ev.endTime).getTime();
        return startMs <= dayEndMs && endMs > dayStartMs && doesEventMatchRoom(ev, roomCode, roomName);
      });
    })
  );

  const succeededLists = settled.filter(r => r.status === 'fulfilled').map(r => r.value);
  const failedReasons = settled.filter(r => r.status === 'rejected').map(r => r.reason?.message || 'Failed to sync calendar');

  if (succeededLists.length === 0 && failedReasons.length > 0) {
    throw new Error(failedReasons[0]);
  }

  const deduped = new Map();
  for (const list of succeededLists) {
    for (const ev of list) {
      const key = `${ev.googleEventId || ev.title}-${ev.startTime}`;
      if (!deduped.has(key)) {
        deduped.set(key, ev);
      }
    }
  }

  return Array.from(deduped.values()).sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );
}

const STARTED_MEETINGS_STORAGE_KEY = 'launchpad-started-meetings';

/**
 * Loads the persisted map of started Google Calendar event IDs from localStorage
 */
export function loadStartedMeetingsMap() {
  try {
    const raw = localStorage.getItem(STARTED_MEETINGS_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {};
}

/**
 * Persists a Google Calendar event ID as manually started in localStorage
 */
export function markMeetingStartedInStorage(eventId) {
  if (!eventId) return;
  const map = loadStartedMeetingsMap();
  map[eventId] = true;
  try {
    localStorage.setItem(STARTED_MEETINGS_STORAGE_KEY, JSON.stringify(map));
  } catch (_) {}
}

/**
 * Evaluates a room's active/upcoming/completed state from its fetched Google Calendar events.
 */
export function syncRoomStateWithTime(room, currentTime, isViewingToday = true) {
  const nowMs = new Date(currentTime).getTime();
  const startedMap = loadStartedMeetingsMap();
  const allEvents = Array.isArray(room.calendarEvents)
    ? [...room.calendarEvents].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    : [];

  const existingHistory = Array.isArray(room.sessionHistory) ? room.sessionHistory : [];

  const withStatus = (ev, status) => ({
    ...ev,
    meetingTitle: ev.meetingTitle || ev.title || 'Reserved Session',
    companyName: ev.companyName || ev.company || 'Reserved Session',
    meetingRoom: ev.meetingRoom || room.shortName || room.name || room.code,
    meetingDate: ev.meetingDate || toLocalDateString(ev.startTime),
    status
  });

  if (!isViewingToday) {
    return {
      ...room,
      currentBooking: null,
      upcomingBookings: allEvents.map(ev => withStatus(ev, 'Upcoming')),
      sessionHistory: existingHistory
    };
  }

  let activeBooking = null;
  const upcomingBookings = [];
  const completedToday = [];

  for (const ev of allEvents) {
    const startMs = new Date(ev.startTime).getTime();
    const endMs = new Date(ev.endTime).getTime();

    if (startMs <= nowMs && endMs > nowMs) {
      if (!activeBooking) {
        const eventKey = ev.googleEventId || ev.id;
        activeBooking = {
          ...withStatus(ev, 'On Progress'),
          isStarted: true,
          meetingStarted: Boolean(ev.meetingStarted || (eventKey && startedMap[eventKey])),
          actualStartTime: ev.startTime
        };
      } else {
        upcomingBookings.push(withStatus(ev, 'Upcoming'));
      }
    } else if (startMs > nowMs) {
      upcomingBookings.push(withStatus(ev, 'Upcoming'));
    } else if (endMs <= nowMs) {
      const durationMinutes = Math.max(1, Math.round((endMs - startMs) / (1000 * 60)));
      completedToday.push({
        id: `${room.id}__${ev.googleEventId || ev.id || ev.title || 'session'}__${ev.startTime}`,
        roomId: room.id,
        googleEventId: ev.googleEventId || ev.id || '',
        company: ev.company,
        companyName: ev.companyName || ev.company,
        organizer: ev.organizer || 'Calendar Host',
        title: ev.title || '',
        meetingTitle: ev.meetingTitle || ev.title || '',
        meetingRoom: room.shortName || room.name || room.code,
        meetingDate: ev.meetingDate || toLocalDateString(ev.startTime),
        status: 'Completed',
        attendees: ev.attendees || 1,
        scheduledStart: ev.startTime,
        actualStart: ev.startTime,
        actualEnd: ev.endTime,
        durationMinutes
      });
    }
  }

  const historyMap = new Map();
  for (const h of existingHistory) {
    historyMap.set(h.id, h);
  }
  for (const h of completedToday) {
    historyMap.set(h.id, h);
  }
  const mergedHistory = Array.from(historyMap.values())
    .sort((a, b) => new Date(b.actualEnd).getTime() - new Date(a.actualEnd).getTime())
    .slice(0, 25);

  return {
    ...room,
    currentBooking: activeBooking,
    upcomingBookings,
    sessionHistory: mergedHistory
  };
}

/**
 * Canonical booking key for deduplicating sessionHistory entries across parent/child rooms
 */
function getHistoryBookingKey(entry) {
  const eventKey = entry?.googleEventId || entry?.title || entry?.company || 'session';
  const startKey = entry?.actualStart || entry?.scheduledStart || '';
  return `${eventKey}__${startKey}`;
}

/**
 * Deduplicates a room's sessionHistory by canonical booking key (preferring native entries over mirrored ones)
 */
function dedupeAndSortHistory(entries) {
  const byKey = new Map();
  for (const entry of entries || []) {
    if (!entry) continue;
    const key = getHistoryBookingKey(entry);
    const existing = byKey.get(key);
    const isMirrored = Boolean(entry.mirroredFrom || String(entry.id || '').includes('__mirrored__'));
    const existingIsMirrored = existing
      ? Boolean(existing.mirroredFrom || String(existing.id || '').includes('__mirrored__'))
      : false;
    if (!existing || (existingIsMirrored && !isMirrored)) {
      byKey.set(key, entry);
    }
  }
  return Array.from(byKey.values())
    .sort((a, b) => new Date(b.actualEnd || b.actualStart || 0).getTime() - new Date(a.actualEnd || a.actualStart || 0).getTime())
    .slice(0, 25);
}

/**
 * Mirrors LP3 parent-child Rental History:
 * - LP3-COMB own entries mirror to BOTH LP3-A1 and LP3-A2
 * - LP3-A1 and LP3-A2 own entries mirror to LP3-COMB without copying to the other child room
 */
export function mirrorLp3ParentChildHistory(roomsList) {
  if (!Array.isArray(roomsList) || roomsList.length === 0) return roomsList;

  const findByCode = (code) =>
    roomsList.find(r => (r.code || '').trim().toUpperCase() === code);

  const combRoom = findByCode('LP3-COMB');
  const a1Room = findByCode('LP3-A1');
  const a2Room = findByCode('LP3-A2');

  if (!combRoom || (!a1Room && !a2Room)) return roomsList;

  const isOwnEntry = (entry, ownCode) => {
    if (!entry) return false;
    if (entry.mirroredFrom && entry.mirroredFrom !== ownCode) return false;
    if (String(entry.id || '').includes('__mirrored__')) return false;
    return true;
  };

  const a1Own = (a1Room?.sessionHistory || []).filter(e => isOwnEntry(e, 'LP3-A1'));
  const a2Own = (a2Room?.sessionHistory || []).filter(e => isOwnEntry(e, 'LP3-A2'));
  const childOwnKeys = new Set([
    ...a1Own.map(getHistoryBookingKey),
    ...a2Own.map(getHistoryBookingKey)
  ]);

  const combOwn = (combRoom.sessionHistory || []).filter(
    e => isOwnEntry(e, 'LP3-COMB') && !childOwnKeys.has(getHistoryBookingKey(e))
  );

  const makeMirroredEntry = (entry, targetRoomId, sourceCode) => ({
    ...entry,
    id: `${targetRoomId}__mirrored__${getHistoryBookingKey(entry)}`,
    roomId: targetRoomId,
    mirroredFrom: sourceCode
  });

  const combExtras = [
    ...a1Own.map(e => makeMirroredEntry(e, combRoom.id, 'LP3-A1')),
    ...a2Own.map(e => makeMirroredEntry(e, combRoom.id, 'LP3-A2'))
  ];

  return roomsList.map(room => {
    const code = (room.code || '').trim().toUpperCase();
    if (code === 'LP3-COMB') {
      return {
        ...room,
        sessionHistory: dedupeAndSortHistory([...(room.sessionHistory || []), ...combExtras])
      };
    }
    if (code === 'LP3-A1' || code === 'LP3-A2') {
      const mirroredFromComb = combOwn.map(e => makeMirroredEntry(e, room.id, 'LP3-COMB'));
      return {
        ...room,
        sessionHistory: dedupeAndSortHistory([...(room.sessionHistory || []), ...mirroredFromComb])
      };
    }
    return room;
  });
}
