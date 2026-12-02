import React, { useState } from 'react';
import {
  Users,
  Clock,
  Briefcase,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Bell,
  CalendarDays,
  Info,
  History,
  Calendar,
  ExternalLink,
  Play,
  AlertCircle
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
  const [isOpen, setIsOpen] = useState(false);
  const historyItems = room.sessionHistory || [];
  const timeDetails = getRoomTimeDetails(room, currentTime);
  const isBooked = isViewingToday && !!room.currentBooking;
  const isLive = isBooked && timeDetails.isStarted;
  const isClientLate = isBooked && timeDetails.isClientLate;
  const scheduledForDate = room.upcomingBookings || [];
  const hasScheduledOnOtherDate = !isViewingToday && scheduledForDate.length > 0;

  let cardBg = 'bg-white dark:bg-[#141714] dark:border dark:border-white/10 shadow-sm hover:shadow-md dark:shadow-md';
  let badgeClasses = 'bg-lime-100/80 text-lime-900 font-bold dark:bg-[#d4eb52]/15 dark:text-[#d4eb52]';
  let progressBarColor = 'from-[#a3cc18] to-[#d4eb52]';

  if (isLive) {
    if (isClientLate) {
      cardBg = 'bg-white border-2 border-red-400 shadow-sm hover:shadow-md dark:bg-[#141714] dark:border-red-500/80 dark:shadow-md';
      badgeClasses = 'bg-red-600 text-white font-bold';
      progressBarColor = 'from-red-500 to-rose-600';
    } else if (timeDetails.isOverdue) {
      cardBg = 'bg-white shadow-sm hover:shadow-md dark:bg-[#141714] dark:border dark:border-white/10 dark:shadow-md';
      badgeClasses = 'bg-rose-600 text-white font-bold animate-pulse';
      progressBarColor = 'from-rose-500 to-red-600';
    } else if (timeDetails.isCritical10) {
      cardBg = 'bg-white shadow-sm hover:shadow-md dark:bg-[#141714] dark:border dark:border-white/10 dark:shadow-md';
      badgeClasses = 'bg-red-600 text-white font-bold animate-pulse';
      progressBarColor = 'from-red-500 to-rose-600';
    } else if (timeDetails.isWarning30) {
      cardBg = 'bg-white shadow-sm hover:shadow-md dark:bg-[#141714] dark:border dark:border-white/10 dark:shadow-md';
      badgeClasses = 'bg-amber-400 text-slate-950 font-black';
      progressBarColor = 'from-amber-500 to-yellow-400';
    } else {
      cardBg = 'bg-white dark:bg-[#141714] dark:border dark:border-white/10 shadow-sm hover:shadow-md dark:shadow-md';
      badgeClasses = 'bg-sky-100 text-sky-800 font-bold dark:bg-sky-500/15 dark:text-sky-400';
      progressBarColor = 'from-sky-500 to-blue-500';
    }
  } else if (hasScheduledOnOtherDate) {
    badgeClasses = 'bg-blue-50 text-blue-800 font-bold dark:bg-blue-500/15 dark:text-blue-300';
  }

  const badgeLabel = isViewingToday
    ? timeDetails.statusLabel
    : hasScheduledOnOtherDate
    ? `${scheduledForDate.length} Scheduled`
    : 'Unbooked';

  return (
    <div className={`rounded-xl p-5 transition-all duration-200 flex flex-col justify-between relative overflow-hidden group ${cardBg}`}>

      {/* Top Progress Accent Bar for Active Sessions */}
      {isLive && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100 dark:bg-neutral-900">
          <div
            className={`h-full bg-gradient-to-r ${progressBarColor} transition-all duration-500`}
            style={{ width: `${timeDetails.progressPercent}%` }}
          />
        </div>
      )}

      {/* Header & Body */}
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-neutral-900 text-slate-700 dark:text-neutral-300">
                {room.code}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium truncate">
                {room.floor}
              </span>
            </div>
            <h3
              onClick={() => onOpenDetailsModal(room)}
              title={room.name}
              className="text-base font-bold text-slate-900 dark:text-white mt-1.5 hover:text-[#6e820f] dark:hover:text-[#c5d63c] transition cursor-pointer truncate"
            >
              {room.shortName || room.name}
            </h3>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span className={`text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1.5 ${badgeClasses}`}>
              {isClientLate && isViewingToday && <AlertCircle className="w-3.5 h-3.5 text-white" />}
              {timeDetails.isCritical10 && isViewingToday && <Flame className="w-3.5 h-3.5 animate-bounce" />}
              {timeDetails.isWarning30 && isViewingToday && <AlertTriangle className="w-3.5 h-3.5" />}
              {timeDetails.isOverdue && isViewingToday && <AlertTriangle className="w-3.5 h-3.5" />}
              {!isBooked && !hasScheduledOnOtherDate && <CheckCircle2 className="w-3.5 h-3.5 text-lime-700 dark:text-[#d4eb52]" />}
              {hasScheduledOnOtherDate && <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
              <span>{badgeLabel}</span>
            </span>

            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-neutral-400 font-medium">
              <Users className="w-3 h-3 text-slate-400" />
              <span>Up to {room.capacity} seats</span>
            </div>
          </div>
        </div>

        {/* Google Calendar Sync Pill */}
        <div className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 dark:bg-white/5 px-3 py-1.5 rounded-xl">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-gray-300 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="font-medium truncate">Google Calendar</span>
          </span>
          {syncStatus?.state === 'synced' ? (
            <span className="text-emerald-600 dark:text-[#d4eb52] font-bold shrink-0">
              {syncStatus.count} {syncStatus.count === 1 ? 'event' : 'events'}
            </span>
          ) : syncStatus?.state === 'error' ? (
            <span className="text-red-600 dark:text-red-400 font-bold shrink-0" title={syncStatus.error}>
              Sync Error
            </span>
          ) : (
            <span className="text-slate-400 dark:text-neutral-500 font-medium shrink-0">Linked</span>
          )}
        </div>

        {/* Active Live Session (Today) */}
        {isBooked ? (
          <div className="space-y-3">
            <div className={`rounded-xl p-3.5 ${
              isClientLate
                ? 'bg-red-100/80 dark:bg-red-950/50'
                : 'bg-emerald-50 dark:bg-emerald-500/15'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <span className={`text-xs font-bold flex items-center gap-1.5 tracking-wide truncate ${
                  isClientLate
                    ? 'text-red-950 dark:text-red-100'
                    : 'text-emerald-950 dark:text-emerald-100'
                }`}>
                  {isClientLate ? (
                    <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
                  ) : (
                    <Briefcase className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  <span className="truncate">{room.currentBooking.company}</span>
                </span>
                <span className={`text-[11px] flex items-center gap-1 font-medium shrink-0 ${
                  isClientLate
                    ? 'text-red-700 dark:text-red-300'
                    : 'text-emerald-700 dark:text-emerald-300'
                }`}>
                  <Users className="w-3 h-3" />
                  {room.currentBooking.attendees}
                </span>
              </div>
              <p className={`text-xs font-medium line-clamp-1 ${
                isClientLate
                  ? 'text-red-900 dark:text-red-200'
                  : 'text-emerald-900 dark:text-emerald-200'
              }`}>
                {room.currentBooking.title}
              </p>
              <div className={`text-[11px] mt-1 truncate ${
                isClientLate
                  ? 'text-red-700/90 dark:text-red-300/80'
                  : 'text-emerald-700/90 dark:text-emerald-300/80'
              }`}>
                <span>Host:</span> {room.currentBooking.organizer}
              </div>
            </div>

            {/* Live Countdown & Progress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-neutral-400 flex items-center gap-1 font-mono">
                  <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500" />
                  {timeDetails.startTimeFormatted} - {timeDetails.endTimeFormatted}
                </span>
                <span className={`font-mono font-bold ${
                  timeDetails.isCritical10
                    ? 'text-red-600 dark:text-red-400 animate-pulse'
                    : timeDetails.isWarning30
                    ? 'text-amber-700 dark:text-amber-400 font-black'
                    : 'text-slate-800 dark:text-neutral-200'
                }`}>
                  {timeDetails.remainingFormatted} left
                </span>
              </div>

              <div className="h-2 w-full bg-slate-100 dark:bg-neutral-900 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${progressBarColor} transition-all duration-300`}
                  style={{ width: `${timeDetails.progressPercent}%` }}
                />
              </div>

              {timeDetails.isCritical10 && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-red-100/80 text-red-950 dark:bg-red-950/60 dark:text-red-200 text-[11px] font-bold">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-red-600 dark:text-red-400 animate-bounce" />
                    <strong>Urgent Alert:</strong> Only 10m left!
                  </span>
                  <span className="font-mono">{timeDetails.remainingMinutes} min</span>
                </div>
              )}

              {timeDetails.isWarning30 && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-100/80 text-amber-950 dark:bg-amber-950/50 dark:text-amber-200 text-[11px] font-bold">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <strong>Wrap-up Stage:</strong> 30m left
                  </span>
                  <span className="font-mono">{timeDetails.remainingMinutes} min</span>
                </div>
              )}
            </div>

            {scheduledForDate.length > 0 && (
              <div className="text-[11px] text-amber-900 dark:text-amber-200 flex items-center justify-between bg-amber-100/80 dark:bg-amber-500/15 px-3 py-2 rounded-xl">
                <span className="flex items-center gap-1.5 truncate font-semibold">
                  <CalendarDays className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
                  <span className="truncate">Next: {scheduledForDate[0].title || scheduledForDate[0].company}</span>
                </span>
                <span className="font-mono text-amber-900 dark:text-amber-300 font-bold shrink-0 ml-2">
                  {new Date(scheduledForDate[0].startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}
          </div>
        ) : hasScheduledOnOtherDate ? (
          /* SCHEDULED BOOKINGS FOR SELECTED NON-TODAY DATE */
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center justify-between px-0.5">
              <span>Upcoming / Scheduled</span>
              <span>{selectedDateFormatted}</span>
            </div>
            <div className="space-y-1.5">
              {scheduledForDate.slice(0, 3).map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-950 dark:text-amber-100 truncate">{ev.title || ev.company}</span>
                    <span className="font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300 shrink-0">
                      {new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-800/80 dark:text-amber-200/70 truncate mt-0.5">
                    Host: {ev.organizer}
                  </div>
                </div>
              ))}
              {scheduledForDate.length > 3 && (
                <div className="text-[11px] text-center font-semibold text-amber-700 dark:text-amber-300">
                  +{scheduledForDate.length - 3} more event(s)
                </div>
              )}
            </div>
          </div>
        ) : (
          /* VACANT / UNBOOKED ROOM STATE */
          <div className="space-y-2.5">
            <div className="p-3.5 rounded-xl bg-lime-50/70 dark:bg-[#252B1E]/70 dark:border dark:border-[#A3B174]/25 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-lime-700 dark:text-[#A3B174] shrink-0" />
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-900 dark:text-[#DCE6C1]">
                  {isViewingToday ? 'Room Vacant & Clear' : 'No Bookings Scheduled'}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-gray-300 truncate">
                  {isViewingToday
                    ? 'No active event right now.'
                    : `Free all day on ${selectedDateFormatted}.`}
                </p>
              </div>
            </div>

            {isViewingToday && scheduledForDate.length > 0 && (
              <div className="text-[11px] bg-amber-100/80 dark:bg-amber-500/15 p-3 rounded-xl space-y-1">
                <div className="text-amber-800 dark:text-amber-300 font-bold text-[10px] uppercase tracking-wider">
                  Upcoming Today ({scheduledForDate.length})
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-950 dark:text-amber-100 truncate">
                    {scheduledForDate[0].title || scheduledForDate[0].company}
                  </span>
                  <span className="font-mono text-amber-900 dark:text-amber-300 font-bold shrink-0">
                    {new Date(scheduledForDate[0].startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Controls */}
      <div className="mt-4 pt-3 flex items-center justify-between gap-2">
        <button
          onClick={() => onOpenDetailsModal(room)}
          className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-gray-100 font-bold text-xs transition flex items-center justify-center gap-1.5"
          title="View Full Room Schedule & Details"
        >
          <Info className="w-3.5 h-3.5" />
          <span>Room Details</span>
        </button>

        {isLive && !timeDetails.meetingStarted && onStartMeeting && (
          <button
            onClick={() => onStartMeeting(room.id)}
            title="Mark client as arrived and start meeting"
            className="py-2 px-3 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 text-xs font-bold transition flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Meeting</span>
          </button>
        )}

        {isLive && (
          <button
            onClick={() => onNotifyRoom(room)}
            title="Send wrap-up chime to room tablet"
            className="py-2 px-3 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 dark:bg-cyan-950/30 dark:hover:bg-cyan-900/40 dark:text-cyan-300 text-xs font-bold transition flex items-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Chime</span>
          </button>
        )}

        {room.googleCalendarUrl && (
          <a
            href={getGoogleCalendarViewUrl(room.googleCalendarUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-500 hover:text-blue-600 dark:bg-white/10 dark:text-gray-200 dark:hover:text-blue-400 dark:hover:bg-white/15 transition"
            title="Open room's Google Calendar"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* Collapsible Rental History */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          aria-expanded={isOpen}
          className="w-full flex items-center justify-between gap-2 py-1 px-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:text-gray-400 dark:hover:text-gray-100 dark:hover:bg-white/5 transition cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <History className="w-3 h-3 shrink-0" />
            <span>RENTAL HISTORY ({historyItems.length})</span>
          </span>
          <span className="text-xs leading-none font-bold" aria-hidden="true">
            {isOpen ? '▾' : '▸'}
          </span>
        </button>

        {isOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-2 space-y-1.5"
          >
            {historyItems.length > 0 ? (
              historyItems.slice(0, 3).map((entry) => {
                const start = new Date(entry.actualStart);
                const end = new Date(entry.actualEnd);
                const fmtDate = (d) =>
                  d.toLocaleDateString([], { month: 'short', day: 'numeric' });
                const fmt = (d) =>
                  d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 border border-slate-100 dark:bg-white/5 dark:border-white/10 px-2.5 py-1.5 rounded-lg"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 dark:text-gray-200 truncate block">
                        {entry.title || entry.company}
                      </span>
                      <span className="text-slate-500 dark:text-gray-400">
                        {fmtDate(start)} &bull; {fmt(start)} – {fmt(end)}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-600 dark:text-gray-300 whitespace-nowrap shrink-0">
                      {entry.durationMinutes}m
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-[11px] text-slate-500 dark:text-gray-400 px-2.5 py-1.5 rounded-lg bg-slate-50/70 border border-slate-100 dark:bg-white/5 dark:border-white/10">
                No rental history recorded
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
