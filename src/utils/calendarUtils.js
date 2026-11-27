// Utility functions for Google Calendar integration and .ics generation

/**
 * Formats a Date object into Google Calendar URL date format: YYYYMMDDTHHmmssZ
 */
export function formatToGoogleCalDate(date) {
  const d = new Date(date);
  return d.toISOString().replace(/-|:|\.\d\d\d/g, '');
}

/**
 * Generates a direct Google Calendar event creation URL
 */
export function createGoogleCalendarUrl({
  title,
  startTime,
  endTime,
  description = '',
  location = ''
}) {
  const start = formatToGoogleCalDate(startTime);
  const end = formatToGoogleCalDate(endTime);
  const details = encodeURIComponent(
    `${description}\n\n📍 Launchpad Coworking Meeting Room Reservation\n⚡ Managed via Launchpad Room Monitor`
  );
  const text = encodeURIComponent(title || 'Launchpad Meeting');
  const loc = encodeURIComponent(location || 'Launchpad Coworking');

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${start}/${end}&details=${details}&location=${loc}`;
}

/**
 * Generates and triggers download of an .ics iCalendar file for offline / Outlook / Apple / Google Calendar import
 */
export function downloadIcsFile({
  title,
  startTime,
  endTime,
  description = '',
  location = ''
}) {
  const start = formatToGoogleCalDate(startTime);
  const end = formatToGoogleCalDate(endTime);
  const now = formatToGoogleCalDate(new Date());

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Launchpad Coworking//Meeting Room Monitor//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:launchpad-${Date.now()}@launchpadcoworking.com`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${title || 'Launchpad Meeting'}`,
    `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
    `LOCATION:${location}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${(title || 'meeting').toLowerCase().replace(/\s+/g, '-')}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
