// Utilities for fetching and parsing Google Calendar Public URLs / iCal (.ics) feeds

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
 * Splits a room's googleCalendarUrl field into an array of one or more URLs
 * (supports multiple URLs separated by newlines or commas for combined rooms)
 */
export function parseCalendarUrlList(input) {
  return (input || '')
    .split(/[\n,]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

/**
 * Normalizes any Google Calendar Public URL, Embed URL, iCal URL, or Calendar ID
 * into a direct .ics feed URL.
 */
export function resolveGoogleCalendarIcsUrl(input) {
  const raw = (input || '').trim();
  if (!raw) return '';

  // Already an .ics URL (public or secret iCal address)
  if (/\.ics(\?.*)?$/i.test(raw) || raw.includes('/calendar/ical/')) {
    return raw;
  }

  // Google Calendar "Public URL to this calendar" (embed?src=...) or ?cid=...
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    try {
      const parsed = new URL(raw);
      const src = parsed.searchParams.get('src') || parsed.searchParams.get('cid');
      if (src) {
        return `https://calendar.google.com/calendar/ical/${encodeURIComponent(src)}/public/basic.ics`;
      }
    } catch (_) {
      // fall through
    }
    return raw;
  }

  // Raw Calendar ID fallback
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
 * Returns a browser-viewable Google Calendar URL from a Public URL / .ics URL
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
 * Parses an iCalendar DTSTART / DTEND value into a Date
 */
function parseIcsDateValue(value, paramsPart = '') {
  const clean = (value || '').trim();
  if (!clean) return null;

  // All-day date: YYYYMMDD
  if (/^\d{8}$/.test(clean)) {
    const y = Number(clean.slice(0, 4));
    const m = Number(clean.slice(4, 6)) - 1;
    const d = Number(clean.slice(6, 8));
    return new Date(y, m, d, 0, 0, 0, 0);
  }

  // Date-time: YYYYMMDDTHHMMSS(Z)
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

  // Check if TZID is specified and differs from local; otherwise treat as local wall-clock time
  const tzMatch = paramsPart.match(/TZID=([^;:]+)/i);
  if (tzMatch && tzMatch[1]) {
    try {
      const tz = tzMatch[1].replace(/^"|"$/g, '');
      // Compute offset between target TZ and UTC at this approximate date
      const approxUtc = new Date(Date.UTC(y, m, d, hh, mm, ss));
      const tzDateStr = approxUtc.toLocaleString('en-US', { timeZone: tz });
      const tzAsLocal = new Date(tzDateStr);
      const diffMs = approxUtc.getTime() - tzAsLocal.getTime();
      return new Date(approxUtc.getTime() + diffMs);
    } catch (_) {
      // Fallback to local if TZID is unknown
    }
  }

  return new Date(y, m, d, hh, mm, ss);
}

/**
 * Parses raw .ics iCalendar text into normalized booking objects
 */
export function parseIcsEvents(icsText) {
  // Unfold RFC 5545 continuation lines (CRLF/LF followed by space or tab)
  const unfolded = (icsText || '').replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events = [];
  let current = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = { attendeesCount: 0 };
      continue;
    }

    if (line === 'END:VEVENT') {
      if (current && current.status !== 'CANCELLED' && current.startDate) {
        const endDate = current.endDate || new Date(current.startDate.getTime() + 60 * 60 * 1000);
        const summary = current.summary || 'Reserved Session';
        const company = summary.includes(' - ')
          ? summary.split(' - ')[0].trim()
          : current.organizerName || summary;

        events.push({
          id: current.uid || `ics-${current.startDate.getTime()}-${events.length}`,
          googleEventId: current.uid || '',
          googleCalendarSynced: true,
          htmlLink: null,
          company,
          title: summary,
          organizer: current.organizerName || current.organizerEmail || 'Calendar Host',
          organizerRole: 'Google Calendar (Public URL)',
          organizerEmail: current.organizerEmail || '',
          attendees: Math.max(1, current.attendeesCount),
          startTime: current.startDate.toISOString(),
          endTime: endDate.toISOString(),
          notes: (current.description || '').slice(0, 220),
          extendedCount: 0,
          isStarted: true
        });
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
      case 'STATUS':
        current.status = valuePart.trim().toUpperCase();
        break;
      case 'DTSTART':
        current.startDate = parseIcsDateValue(valuePart, paramsPart);
        break;
      case 'DTEND':
        current.endDate = parseIcsDateValue(valuePart, paramsPart);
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

  return events.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

/**
 * Fetches all events for a single room on a specific date from one or more Google Calendar Public / Secret iCal URLs
 */
export async function fetchRoomCalendarEvents({ calendarUrl, targetDate }) {
  const urls = parseCalendarUrlList(calendarUrl);
  if (urls.length === 0) {
    throw new Error('No Google Calendar Public URL configured.');
  }

  const base = typeof targetDate === 'string'
    ? parseLocalDateString(targetDate)
    : new Date(targetDate || Date.now());
  const dayStartMs = new Date(base).setHours(0, 0, 0, 0);
  const dayEndMs = new Date(base).setHours(23, 59, 59, 999);

  const perUrlEvents = await Promise.all(
    urls.map(async (singleUrl) => {
      const icsUrl = resolveGoogleCalendarIcsUrl(singleUrl);
      const fetchUrl = toProxiedUrl(icsUrl);
      const response = await fetch(fetchUrl, {
        headers: {
          Accept: 'text/calendar, text/plain, */*'
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Calendar not found (404). Make sure the calendar is set to "Make available to public" or use its Secret iCal URL.');
        }
        throw new Error(`HTTP ${response.status} while fetching calendar`);
      }

      const text = await response.text();
      if (!text.includes('BEGIN:VCALENDAR')) {
        throw new Error('Invalid calendar response. Ensure the URL is a valid Google Calendar Public URL or .ics link.');
      }

      return parseIcsEvents(text).filter(ev => {
        const startMs = new Date(ev.startTime).getTime();
        const endMs = new Date(ev.endTime).getTime();
        return startMs <= dayEndMs && endMs > dayStartMs;
      });
    })
  );

  // Merge and deduplicate events across multiple combined feeds
  const deduped = new Map();
  for (const list of perUrlEvents) {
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

/**
 * Evaluates a room's active/upcoming/completed state from its fetched Google Calendar events.
 */
export function syncRoomStateWithTime(room, currentTime, isViewingToday = true) {
  const nowMs = new Date(currentTime).getTime();
  const allEvents = Array.isArray(room.calendarEvents)
    ? [...room.calendarEvents].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    : [];

  const existingHistory = Array.isArray(room.sessionHistory) ? room.sessionHistory : [];

  if (!isViewingToday) {
    return {
      ...room,
      currentBooking: null,
      upcomingBookings: allEvents,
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
        activeBooking = {
          ...ev,
          isStarted: true,
          actualStartTime: ev.startTime
        };
      } else {
        upcomingBookings.push(ev);
      }
    } else if (startMs > nowMs) {
      upcomingBookings.push(ev);
    } else if (endMs <= nowMs) {
      const durationMinutes = Math.max(1, Math.round((endMs - startMs) / (1000 * 60)));
      completedToday.push({
        id: `${room.id}__${ev.googleEventId || ev.id || ev.title || 'session'}__${ev.startTime}`,
        roomId: room.id,
        googleEventId: ev.googleEventId || ev.id || '',
        company: ev.company,
        organizer: ev.organizer || 'Calendar Host',
        title: ev.title || '',
        attendees: ev.attendees || 1,
        scheduledStart: ev.startTime,
        actualStart: ev.startTime,
        actualEnd: ev.endTime,
        durationMinutes
      });
    }
  }

  // Merge newly completed today with persisted Supabase history (deduplicated by id, newest first)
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
