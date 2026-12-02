import React from 'react';
import { AlertTriangle, Flame, BellRing, Clock, AlarmClock, Check } from 'lucide-react';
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

  // Find rooms in critical 10m alert or warning 30m alert (respecting Snooze / Done)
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
    <div className="space-y-3">
      {roomsWithAlerts.map(({ room, timeDetails }) => {
        const isCritical = timeDetails.isCritical10 || timeDetails.isOverdue;
        const bannerBorder = isCritical
          ? 'border-red-300 bg-red-50/95 text-red-950 shadow-md shadow-red-500/10 dark:border-red-500/80 dark:bg-red-950/40 dark:shadow-red-950/50'
          : 'border-amber-300 bg-amber-50/95 text-amber-950 shadow-md shadow-amber-500/10 dark:border-amber-500/80 dark:bg-amber-950/30 dark:shadow-amber-950/30';

        const tagBg = isCritical
          ? 'bg-red-600 text-white animate-pulse'
          : 'bg-amber-400 text-slate-950 font-black';

        return (
          <div
            key={room.id}
            className={`rounded-2xl border p-4 transition-all duration-300 backdrop-blur-sm ${bannerBorder} flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}
          >
            {/* Warning Info */}
            <div className="flex items-start gap-3.5">
              <div className={`p-2.5 rounded-xl ${
                isCritical 
                  ? 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400' 
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
              } shrink-0 mt-0.5`}>
                {isCritical ? <Flame className="w-5 h-5 animate-bounce" /> : <AlertTriangle className="w-5 h-5" />}
              </div>
              
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-md font-bold ${tagBg}`}>
                    {timeDetails.isOverdue 
                      ? 'SESSION OVERDUE' 
                      : isCritical 
                      ? '10-MINUTE ALERT: EXPIRING SOON' 
                      : '30-MINUTE NOTICE: WRAP-UP STAGE'}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {room.name} ({room.code})
                  </span>
                  <span className="text-xs text-slate-500 dark:text-neutral-400">• {room.floor}</span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-neutral-300">
                  <span>
                    Booked by <strong className="text-slate-900 dark:text-white font-bold">{room.currentBooking?.company}</strong>
                    {room.currentBooking?.organizer && ` (${room.currentBooking.organizer})`}
                  </span>
                  <span className="text-slate-400 dark:text-neutral-500">•</span>
                  <span className="flex items-center gap-1 font-mono text-slate-800 dark:text-neutral-200">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    Ends at {timeDetails.endTimeFormatted}
                  </span>
                  <span className="text-slate-400 dark:text-neutral-500">•</span>
                  <span className={`font-mono font-bold ${isCritical ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'}`}>
                    Time Left: {timeDetails.remainingFormatted}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Monitoring Actions */}
            <div className="flex flex-wrap items-center gap-2 self-end md:self-center shrink-0">
              {onSnoozeAlert && (
                <button
                  type="button"
                  onClick={() => onSnoozeAlert(room, 5)}
                  title="Snooze notification for 5 minutes"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 shadow-sm dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:text-neutral-200 dark:border-neutral-800 transition"
                >
                  <AlarmClock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Snooze</span>
                </button>
              )}
              {onDoneAlert && (
                <button
                  type="button"
                  onClick={() => onDoneAlert(room)}
                  title="Acknowledge and dismiss alert for this meeting"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 border border-[#b8ce35] shadow-sm transition"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNotifyRoom(room)}
                title="Send audio/visual chime to in-room tablet display"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 shadow-sm dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:text-neutral-200 dark:border-neutral-800 transition"
              >
                <BellRing className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Notify Room</span>
              </button>
            </div>

          </div>
        );
      })}
    </div>
  );
}
