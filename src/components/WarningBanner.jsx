import React from 'react';
import { AlertTriangle, AlertOctagon, BellRing, Clock, AlarmClock, Check } from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';

export default function WarningBanner({
  rooms,
  currentTime,
  onNotifyRoom,
  snoozedAlerts = {},
  dismissedAlerts = {},
  onSnoozeAlert,
  onDoneAlert
}) {
  const nowMs = new Date(currentTime).getTime();

  // Rooms in critical 10m alert, overdue, or 30m warning (respecting Snooze / Done)
  const roomsWithAlerts = rooms
    .map(room => ({
      room,
      timeDetails: getRoomTimeDetails(room, currentTime),
      alertKey: `${room.id}__${room.currentBooking?.id || room.currentBooking?.startTime || ''}`
    }))
    .filter(item => {
      if (!(item.timeDetails.isCritical10 || item.timeDetails.isWarning30 || item.timeDetails.isOverdue)) {
        return false;
      }
      if (dismissedAlerts[item.alertKey]) return false;
      const snoozeUntil = snoozedAlerts[item.alertKey];
      if (snoozeUntil && nowMs < snoozeUntil) return false;
      return true;
    })
    .sort((a, b) => a.timeDetails.remainingSecondsTotal - b.timeDetails.remainingSecondsTotal);

  if (roomsWithAlerts.length === 0) return null;

  return (
    <section aria-label="Active room alerts" className="space-y-2">
      {roomsWithAlerts.map(({ room, timeDetails }) => {
        const isCritical = timeDetails.isCritical10 || timeDetails.isOverdue;

        const containerClasses = isCritical
          ? 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/80 border-l-rose-600 dark:border-l-rose-400'
          : 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/80 border-l-amber-600 dark:border-l-amber-400';

        const tagClasses = isCritical
          ? 'bg-rose-600 text-white'
          : 'bg-amber-500 text-[#16180c]';

        return (
          <div
            key={room.id}
            role="status"
            className={`rounded-md border border-l-[3px] px-4 py-3 ${containerClasses} flex flex-col md:flex-row items-start md:items-center justify-between gap-3`}
          >
            <div className="flex items-start gap-3 min-w-0">
              {isCritical ? (
                <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-mono text-xs uppercase tracking-wide px-1.5 py-0.5 rounded font-bold ${tagClasses}`}>
                    {timeDetails.isOverdue
                      ? 'Overdue'
                      : isCritical
                      ? '10m Final'
                      : '30m Wrap-up'}
                  </span>
                  <span className="text-sm font-bold text-ink">
                    {room.shortName || room.name}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    {room.code}
                  </span>
                  <span className="text-xs text-ink-muted">· {room.floor}</span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                  <span>
                    <strong className="text-ink font-semibold">{room.currentBooking?.company}</strong>
                    {room.currentBooking?.organizer && ` (${room.currentBooking.organizer})`}
                  </span>
                  <span className="text-line-strong" aria-hidden="true">|</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                    Ends {timeDetails.endTimeFormatted}
                  </span>
                  <span className="text-line-strong" aria-hidden="true">|</span>
                  <span className={`font-mono font-bold tabular-nums ${
                    isCritical ? 'text-rose-700 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300'
                  }`}>
                    {timeDetails.remainingFormatted} left
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-end md:self-center shrink-0">
              {onSnoozeAlert && (
                <button
                  type="button"
                  onClick={() => onSnoozeAlert(room, 5)}
                  title="Snooze notification for 5 minutes"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-surface hover:bg-subtle text-ink border border-line-strong"
                >
                  <AlarmClock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <span>Snooze</span>
                </button>
              )}

              {onDoneAlert && (
                <button
                  type="button"
                  onClick={() => onDoneAlert(room)}
                  title="Acknowledge and dismiss alert for this meeting"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink border border-[#aebf22]"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Done</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNotifyRoom(room)}
                title="Send audio/visual chime to in-room tablet display"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-surface hover:bg-subtle text-ink border border-line-strong"
              >
                <BellRing className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                <span>Notify Room</span>
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
