import React from 'react';
import {
  Users,
  Clock,
  AlertTriangle,
  AlertOctagon,
  AlertCircle,
  CheckCircle2,
  Bell,
  Calendar,
  ExternalLink,
  ArrowUpRight,
  Play
} from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';
import { getGoogleCalendarViewUrl } from '../utils/calendarUtils';

export default function RoomCard({
  room,
  currentTime,
  isViewingToday = true,
  selectedDateFormatted = 'Today',
  syncStatus,
  onNotifyRoom,
  onStartMeeting,
  onOpenDetailsModal
}) {
  const historyItems = room.sessionHistory || [];
  const timeDetails = getRoomTimeDetails(room, currentTime);
  const isBooked = isViewingToday && !!room.currentBooking;
  const isLive = isBooked && timeDetails.isStarted;
  const isClientLate = isBooked && timeDetails.isClientLate;
  const scheduledForDate = room.upcomingBookings || [];
  const hasScheduledOnOtherDate = !isViewingToday && scheduledForDate.length > 0;

  let railClass = 'border-l-launchpad-olive dark:border-l-launchpad-lime';
  let statusBadgeClass = 'text-launchpad-olive dark:text-launchpad-lime bg-launchpad-olive-soft/75 dark:bg-launchpad-lime/10 border-launchpad-olive/20 dark:border-launchpad-lime/25';
  let progressBarClass = 'bg-launchpad-olive dark:bg-launchpad-lime';
  let surfaceTint = 'bg-surface';

  if (isLive) {
    if (isClientLate) {
      railClass = 'border-l-rose-600 dark:border-l-rose-400';
      statusBadgeClass = 'bg-rose-600 text-white border-rose-600';
      progressBarClass = 'bg-rose-600 dark:bg-rose-400';
      surfaceTint = 'bg-rose-50/40 dark:bg-rose-950/20';
    } else if (timeDetails.isOverdue || timeDetails.isCritical10) {
      railClass = 'border-l-rose-600 dark:border-l-rose-400';
      statusBadgeClass = 'bg-rose-600 text-white border-rose-600';
      progressBarClass = 'bg-rose-600 dark:bg-rose-400';
      surfaceTint = 'bg-rose-50/35 dark:bg-rose-950/15';
    } else if (timeDetails.isWarning30) {
      railClass = 'border-l-amber-600 dark:border-l-amber-400';
      statusBadgeClass = 'bg-amber-500 text-[#16180c] border-amber-500';
      progressBarClass = 'bg-amber-500 dark:bg-amber-400';
      surfaceTint = 'bg-amber-50/35 dark:bg-amber-950/15';
    } else {
      railClass = 'border-l-sky-600 dark:border-l-sky-400';
      statusBadgeClass = 'text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800/80';
      progressBarClass = 'bg-sky-600 dark:bg-sky-400';
    }
  } else if (hasScheduledOnOtherDate) {
    railClass = 'border-l-amber-600 dark:border-l-amber-400';
    statusBadgeClass = 'text-amber-900 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/80';
  }

  const badgeLabel = isViewingToday
    ? timeDetails.statusLabel
    : hasScheduledOnOtherDate
    ? `${scheduledForDate.length} Scheduled`
    : 'Unbooked';

  return (
    <article
      className={`rounded-lg border border-line border-l-[3px] ${railClass} ${surfaceTint} flex flex-col justify-between overflow-hidden hover:border-line-strong transition-colors`}
    >
      {/* Card Main Content */}
      <div className="p-4 space-y-3.5">
        {/* Room Identity & Status */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="font-mono font-semibold text-ink-secondary">
                {room.code}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Users className="w-3 h-3" aria-hidden="true" />
                <span>{room.capacity} seats</span>
              </span>
            </div>

            <h3 className="mt-1">
              <button
                type="button"
                onClick={() => onOpenDetailsModal(room)}
                title={room.name}
                className="text-left text-base font-bold text-ink hover:text-launchpad-olive dark:hover:text-launchpad-lime truncate max-w-full block"
              >
                {room.shortName || room.name}
              </button>
            </h3>
          </div>

          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold border shrink-0 ${statusBadgeClass}`}>
            {isClientLate && isViewingToday && (
              <AlertCircle className="w-3 h-3" aria-hidden="true" />
            )}
            {!isClientLate && (timeDetails.isCritical10 || timeDetails.isOverdue) && isViewingToday && (
              <AlertOctagon className="w-3 h-3" aria-hidden="true" />
            )}
            {!isClientLate && timeDetails.isWarning30 && isViewingToday && (
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
            )}
            {!isBooked && !hasScheduledOnOtherDate && (
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            )}
            {hasScheduledOnOtherDate && (
              <Calendar className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{badgeLabel}</span>
          </span>
        </div>

        {/* Body: Active Session / Non-Today Schedule / Vacant */}
        {isBooked ? (
          <div className="pt-3 border-t border-line space-y-3">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-bold truncate ${
                  isClientLate ? 'text-rose-800 dark:text-rose-200' : 'text-ink'
                }`}>
                  {room.currentBooking.company}
                </span>
                {room.currentBooking.attendees && (
                  <span className="text-xs font-mono text-ink-muted tabular-nums shrink-0">
                    {room.currentBooking.attendees} ppl
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-secondary line-clamp-1">
                {room.currentBooking.title}
              </p>
              <p className="text-xs text-ink-muted truncate">
                Host: {room.currentBooking.organizer}
              </p>
            </div>

            {/* Live Countdown & Progress */}
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
                <span className="text-ink-secondary inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                  <span>{timeDetails.startTimeFormatted} – {timeDetails.endTimeFormatted}</span>
                </span>
                <span className={`font-bold ${
                  isClientLate || timeDetails.isCritical10 || timeDetails.isOverdue
                    ? 'text-rose-700 dark:text-rose-300'
                    : timeDetails.isWarning30
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-ink'
                }`}>
                  {timeDetails.remainingFormatted} left
                </span>
              </div>

              <div className="h-1.5 w-full bg-subtle rounded-sm overflow-hidden">
                <div
                  className={`h-full ${progressBarClass} transition-all duration-300`}
                  style={{ width: `${timeDetails.progressPercent}%` }}
                />
              </div>
            </div>

            {scheduledForDate.length > 0 && (
              <div className="pt-2 border-t border-line/70 flex items-center justify-between gap-2 text-xs text-ink-secondary">
                <span className="truncate">
                  <span className="text-ink-muted">Next: </span>
                  <span className="font-semibold text-ink">{scheduledForDate[0].title || scheduledForDate[0].company}</span>
                </span>
                <span className="font-mono tabular-nums text-ink-muted shrink-0">
                  {new Date(scheduledForDate[0].startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}
          </div>
        ) : hasScheduledOnOtherDate ? (
          <div className="pt-3 border-t border-line space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
              <span>SCHEDULE</span>
              <span>{selectedDateFormatted}</span>
            </div>
            <ul className="divide-y divide-line/70">
              {scheduledForDate.slice(0, 3).map((ev) => (
                <li key={ev.id} className="py-1.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink truncate">{ev.title || ev.company}</span>
                    <span className="font-mono tabular-nums text-ink-secondary shrink-0">
                      {new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–{new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted truncate">
                    Host: {ev.organizer}
                  </div>
                </li>
              ))}
            </ul>
            {scheduledForDate.length > 3 && (
              <div className="text-xs font-mono text-ink-muted">
                +{scheduledForDate.length - 3} more
              </div>
            )}
          </div>
        ) : (
          <div className="pt-3 border-t border-line space-y-2.5">
            <p className="text-xs text-ink-secondary">
              {isViewingToday
                ? 'Vacant and ready for bookings.'
                : `Free all day on ${selectedDateFormatted}.`}
            </p>

            {isViewingToday && scheduledForDate.length > 0 && (
              <div className="pt-2 border-t border-line/70 flex items-center justify-between gap-2 text-xs">
                <span className="truncate">
                  <span className="text-ink-muted">Next: </span>
                  <span className="font-semibold text-ink">{scheduledForDate[0].title || scheduledForDate[0].company}</span>
                </span>
                <span className="font-mono tabular-nums text-ink-secondary shrink-0">
                  {new Date(scheduledForDate[0].startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Native Collapsible Rental History Disclosure */}
        <details className="disclosure-panel pt-2.5 border-t border-line/70">
          <summary className="text-xs font-mono text-ink-muted hover:text-ink py-0.5 select-none">
            <span>Rental History ({historyItems.length})</span>
          </summary>

          <div className="pt-2">
            {historyItems.length > 0 ? (
              <ul className="divide-y divide-line/60">
                {historyItems.slice(0, 3).map((entry) => {
                  const start = new Date(entry.actualStart);
                  const end = new Date(entry.actualEnd);
                  return (
                    <li
                      key={entry.id}
                      className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-ink truncate block">
                          {entry.title || entry.company}
                        </span>
                        <span className="text-ink-muted font-mono tabular-nums">
                          {start.toLocaleDateString([], { month: 'short', day: 'numeric' })} · {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–{end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-ink-secondary tabular-nums shrink-0">
                        {entry.durationMinutes}m
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-ink-muted py-1">
                No rental history recorded yet.
              </p>
            )}
          </div>
        </details>
      </div>

      {/* Hairline Footer Bar */}
      <div className="px-4 py-2.5 bg-elevated border-t border-line flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-mono text-ink-muted min-w-0">
          {syncStatus?.state === 'synced' ? (
            <span className="truncate tabular-nums">
              {syncStatus.count} {syncStatus.count === 1 ? 'event' : 'events'}
            </span>
          ) : syncStatus?.state === 'error' ? (
            <span className="text-rose-700 dark:text-rose-400 font-semibold truncate" title={syncStatus.error}>
              Sync error
            </span>
          ) : (
            <span className="truncate">Calendar linked</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {isLive && !timeDetails.meetingStarted && onStartMeeting && (
            <button
              type="button"
              onClick={() => onStartMeeting(room.id)}
              title="Mark client as arrived and start meeting"
              className="px-2.5 py-1 rounded bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink border border-[#aebf22] text-xs font-bold inline-flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>Start</span>
            </button>
          )}

          {isLive && (
            <button
              type="button"
              onClick={() => onNotifyRoom(room)}
              title="Send wrap-up chime to room tablet"
              className="px-2.5 py-1 rounded bg-surface hover:bg-subtle border border-line text-xs font-semibold text-ink inline-flex items-center gap-1"
            >
              <Bell className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
              <span>Chime</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenDetailsModal(room)}
            className="px-2.5 py-1 rounded bg-surface hover:bg-subtle border border-line text-xs font-semibold text-ink inline-flex items-center gap-1"
          >
            <span>Details</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
          </button>

          {room.googleCalendarUrl && (
            <a
              href={getGoogleCalendarViewUrl(room.googleCalendarUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded bg-surface hover:bg-subtle border border-line text-ink-muted hover:text-ink"
              title="Open room's Google Calendar"
              aria-label={`Open ${room.name} in Google Calendar`}
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
