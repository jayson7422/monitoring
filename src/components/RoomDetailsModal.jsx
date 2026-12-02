import React, { useEffect, useRef, useId } from 'react';
import {
  X,
  Calendar,
  Bell,
  CheckCircle2,
  ExternalLink,
  CalendarDays,
  Settings2,
  History,
  Play
} from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';
import { getGoogleCalendarViewUrl } from '../utils/calendarUtils';

export default function RoomDetailsModal({
  isOpen,
  onClose,
  room,
  currentTime,
  isViewingToday = true,
  selectedDateFormatted = 'Today',
  onNotifyRoom,
  onStartMeeting,
  onOpenCalendarSettings
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const shouldShow = Boolean(isOpen && room);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (shouldShow && !dialog.open) {
      dialog.showModal();
    } else if (!shouldShow && dialog.open) {
      dialog.close();
    }
  }, [shouldShow]);

  // Fallback for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e) => { pressedOutside = isOutside(e); };
    const onUp = (e) => { if (pressedOutside && isOutside(e)) dialog.close(); };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const timeDetails = room ? getRoomTimeDetails(room, currentTime) : null;
  const isBooked = Boolean(room?.currentBooking);
  const isLive = Boolean(isBooked && timeDetails?.isStarted);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => {
        if (isOpen && onClose) onClose();
      }}
      className="app-dialog w-[min(42rem,calc(100vw-2rem))]"
    >
      {room && timeDetails && (
        <>
          {/* Header */}
          <div className="px-6 py-4 border-b border-line bg-elevated flex items-start justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="font-mono font-semibold text-ink-secondary">
                  {room.code}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{room.floor}{room.zone ? ` · ${room.zone}` : ''}</span>
              </div>
              <h1 id={titleId} className="text-lg font-bold text-ink mt-1 truncate">
                {room.name}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                timeDetails.isClientLate || timeDetails.isCritical10 || timeDetails.isOverdue
                  ? 'bg-rose-600 text-white border-rose-600'
                  : timeDetails.isWarning30
                  ? 'bg-amber-500 text-[#16180c] border-amber-500'
                  : isBooked
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                  : 'bg-launchpad-olive-soft/75 dark:bg-launchpad-lime/15 text-launchpad-olive dark:text-launchpad-lime border-launchpad-olive/25 dark:border-launchpad-lime/30'
              }`}>
                {timeDetails.statusLabel}
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close room details"
                className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-subtle"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-6 space-y-6 overflow-y-auto">
            {/* Active Session or Vacant State */}
            {isBooked ? (
              <section
                aria-label="Active session"
                className={`rounded-md p-4 border border-l-[3px] ${
                  timeDetails.isClientLate || timeDetails.isCritical10 || timeDetails.isOverdue
                    ? 'bg-rose-50/60 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800 border-l-rose-600 dark:border-l-rose-400'
                    : timeDetails.isWarning30
                    ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 border-l-amber-600 dark:border-l-amber-400'
                    : 'bg-elevated border-line border-l-sky-600 dark:border-l-sky-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                    {timeDetails.isClientLate ? 'Awaiting Arrival (Client Late)' : 'Live Session'}
                  </span>
                  <span className={`font-mono text-xs font-bold tabular-nums ${
                    timeDetails.isClientLate || timeDetails.isCritical10 || timeDetails.isOverdue
                      ? 'text-rose-700 dark:text-rose-300'
                      : timeDetails.isWarning30
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-ink'
                  }`}>
                    {timeDetails.remainingFormatted} left
                  </span>
                </div>

                <h2 className="text-base font-bold text-ink">
                  {room.currentBooking.company}
                </h2>
                <p className="text-sm text-ink-secondary mt-0.5">
                  {room.currentBooking.title}
                </p>

                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-3 border-t border-line text-xs">
                  <div>
                    <dt className="text-ink-muted">Organizer</dt>
                    <dd className="font-semibold text-ink mt-0.5">{room.currentBooking.organizer}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Source</dt>
                    <dd className="font-semibold text-ink mt-0.5">{room.currentBooking.organizerRole || 'Google Calendar'}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Attendees</dt>
                    <dd className="font-mono font-semibold text-ink mt-0.5 tabular-nums">{room.currentBooking.attendees} people</dd>
                  </div>
                </dl>

                <div className="mt-4 pt-3 border-t border-line space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-ink-secondary">
                      {timeDetails.startTimeFormatted} – {timeDetails.endTimeFormatted}
                    </span>
                    <span className="font-semibold text-ink">
                      {timeDetails.elapsedMinutes}m / {timeDetails.totalMinutes}m
                    </span>
                  </div>

                  <div className="h-1.5 w-full bg-subtle rounded-sm overflow-hidden">
                    <div
                      className={`h-full ${
                        timeDetails.isClientLate || timeDetails.isCritical10 || timeDetails.isOverdue
                          ? 'bg-rose-600 dark:bg-rose-400'
                          : timeDetails.isWarning30
                          ? 'bg-amber-500'
                          : 'bg-sky-600 dark:bg-sky-400'
                      }`}
                      style={{ width: `${timeDetails.progressPercent}%` }}
                    />
                  </div>
                </div>

                {room.currentBooking.notes && (
                  <div className="mt-4 pt-3 border-t border-line text-xs text-ink-secondary">
                    <strong className="text-ink">Notes: </strong>
                    {room.currentBooking.notes}
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-end gap-2">
                  {room.currentBooking.htmlLink && (
                    <a
                      href={room.currentBooking.htmlLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-md bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink inline-flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                      <span>Open Event</span>
                      <ExternalLink className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                    </a>
                  )}

                  {isLive && !timeDetails.meetingStarted && onStartMeeting && (
                    <button
                      type="button"
                      onClick={() => onStartMeeting(room.id)}
                      className="px-3 py-1.5 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink border border-[#aebf22] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Start Meeting</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onNotifyRoom(room)}
                    className="px-3 py-1.5 rounded-md bg-surface hover:bg-subtle text-ink border border-line-strong text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Bell className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                    <span>Send In-Room Chime</span>
                  </button>
                </div>
              </section>
            ) : (
              <div className="rounded-md p-4 bg-elevated border border-line border-l-[3px] border-l-launchpad-olive dark:border-l-launchpad-lime flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-launchpad-olive dark:text-launchpad-lime shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-ink">Room is Vacant</h2>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    No active event is scheduled on this room&apos;s linked Google Calendar right now.
                  </p>
                </div>
              </div>
            )}

            {/* Linked Calendar Feed Bar */}
            <div className="p-3.5 rounded-md bg-elevated border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                  Linked Calendar Feed
                </div>
                <div className="text-xs font-mono text-ink mt-0.5 [overflow-wrap:anywhere]">
                  {room.googleCalendarUrl || 'Configured via server Secret ICS'}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onOpenCalendarSettings && (
                  <button
                    type="button"
                    onClick={onOpenCalendarSettings}
                    className="px-3 py-1.5 rounded-md bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink inline-flex items-center gap-1.5"
                  >
                    <Settings2 className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                    <span>Edit Feed</span>
                  </button>
                )}
                {room.googleCalendarUrl && (
                  <a
                    href={getGoogleCalendarViewUrl(room.googleCalendarUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-md bg-ink text-canvas dark:bg-launchpad-lime dark:text-launchpad-lime-ink text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>Calendar</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            {/* Upcoming / Scheduled Calendar Events */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isViewingToday
                    ? `Upcoming Today (${room.upcomingBookings?.length || 0})`
                    : `Scheduled on ${selectedDateFormatted} (${room.upcomingBookings?.length || 0})`}
                </span>
              </h2>

              {room.upcomingBookings && room.upcomingBookings.length > 0 ? (
                <ul className="border border-line rounded-md divide-y divide-line overflow-hidden">
                  {room.upcomingBookings.map((ev) => (
                    <li
                      key={ev.id}
                      className="px-3.5 py-2.5 bg-surface flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-ink truncate">{ev.title || ev.company}</div>
                        <div className="text-ink-muted truncate">
                          {ev.company} · Host: {ev.organizer}
                        </div>
                      </div>
                      <div className="font-mono font-semibold tabular-nums text-ink-secondary shrink-0">
                        {new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted py-1">
                  No further events scheduled for this date.
                </p>
              )}
            </section>

            {/* Rental History */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Rental History ({room.sessionHistory?.length || 0})</span>
              </h2>

              {room.sessionHistory && room.sessionHistory.length > 0 ? (
                <ul className="border border-line rounded-md divide-y divide-line max-h-56 overflow-y-auto">
                  {room.sessionHistory.slice(0, 15).map((entry) => {
                    const start = new Date(entry.actualStart);
                    const end = new Date(entry.actualEnd);
                    return (
                      <li
                        key={entry.id}
                        className="px-3.5 py-2.5 bg-surface flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-ink truncate">{entry.title || entry.company}</div>
                          <div className="text-ink-muted truncate">
                            {start.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} · Host: {entry.organizer}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="font-semibold text-ink-secondary">
                            {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div className="text-ink-muted">
                            {entry.durationMinutes} min
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted py-1">
                  No completed rentals recorded for this room yet.
                </p>
              )}
            </section>

            {/* Space Specifications */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted">
                Specifications
              </h2>
              <dl className="grid grid-cols-3 gap-3 border border-line rounded-md p-3.5 bg-elevated text-xs">
                <div>
                  <dt className="text-ink-muted">Capacity</dt>
                  <dd className="font-mono font-semibold text-ink mt-0.5 tabular-nums">{room.capacity} seats</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Room Type</dt>
                  <dd className="font-semibold text-ink mt-0.5">{room.type}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Location</dt>
                  <dd className="font-semibold text-ink mt-0.5">{room.floor}</dd>
                </div>
              </dl>
            </section>
          </div>
        </>
      )}
    </dialog>
  );
}
