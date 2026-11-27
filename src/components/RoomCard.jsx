import React from 'react';
import { 
  Users, 
  Clock, 
  Briefcase, 
  AlertTriangle, 
  Flame, 
  CheckCircle2, 
  FastForward, 
  LogOut, 
  Bell, 
  CalendarDays,
  Info,
  Play,
  History,
  Edit3,
  Calendar
} from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';

export default function RoomCard({ 
  room, 
  currentTime, 
  onExtendBooking, 
  onEndBooking, 
  onNotifyRoom, 
  onOpenBookingModal,
  onOpenDetailsModal,
  onStartBooking,
  onOpenEditModal
}) {
  const timeDetails = getRoomTimeDetails(room, currentTime);
  const isBooked = !!room.currentBooking;
  const isLive = isBooked && timeDetails.isStarted;

  // Visual card styles based on room state
  let cardBorder = 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/90 shadow-sm hover:shadow-md';
  let badgeClasses = 'bg-lime-100 text-lime-900 border-lime-300 font-bold dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30';
  let progressBarColor = 'from-[#a3cc18] to-[#d4eb52]';

  if (isLive) {
    if (timeDetails.isOverdue) {
      cardBorder = 'border-rose-400 bg-rose-50/40 warning-10-card dark:border-rose-500/80 dark:bg-rose-950/20';
      badgeClasses = 'bg-rose-600 text-white font-bold animate-pulse';
      progressBarColor = 'from-rose-500 to-red-600';
    } else if (timeDetails.isCritical10) {
      cardBorder = 'border-red-400 bg-red-50/40 warning-10-card dark:border-red-500/80 dark:bg-red-950/20';
      badgeClasses = 'bg-red-600 text-white font-bold animate-pulse';
      progressBarColor = 'from-red-500 to-rose-600';
    } else if (timeDetails.isWarning30) {
      cardBorder = 'border-amber-400 bg-amber-50/30 warning-30-card dark:border-amber-500/70 dark:bg-amber-950/20';
      badgeClasses = 'bg-amber-400 text-slate-950 font-black border-amber-500/40';
      progressBarColor = 'from-amber-500 to-yellow-400';
    } else {
      cardBorder = 'border-sky-300 bg-sky-50/20 dark:border-slate-700/80 dark:bg-slate-900/90';
      badgeClasses = 'bg-sky-100 text-sky-800 border-sky-300 font-bold dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/30';
      progressBarColor = 'from-sky-500 to-blue-500';
    }
  } else if (isBooked) {
    // Booked but NOT started yet (waiting for manual start)
    cardBorder = 'border-amber-300/80 bg-amber-50/15 dark:border-amber-600/40 dark:bg-amber-950/10 shadow-sm';
    badgeClasses = 'bg-amber-100 text-amber-950 border-amber-300 font-bold dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40';
  }

  return (
    <div className={`rounded-2xl border p-5 transition-all duration-200 flex flex-col justify-between relative overflow-hidden group ${cardBorder}`}>
      
      {/* Top Banner Accent Indicator for active live sessions */}
      {isLive && (
        <div className="absolute top-0 left-0 right-0 h-1">
          <div 
            className={`h-full bg-gradient-to-r ${progressBarColor} transition-all duration-500`}
            style={{ width: `${timeDetails.progressPercent}%` }}
          />
        </div>
      )}

      {/* Header section: Room Name, Code, Floor, Status Badge */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80">
                {room.code}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{room.floor}</span>
            </div>
            <h3 
              onClick={() => onOpenDetailsModal(room)}
              className="text-base font-bold text-slate-900 dark:text-white mt-1 hover:text-[#769305] dark:hover:text-lime-400 transition cursor-pointer flex items-center gap-1.5"
            >
              <span>{room.name}</span>
            </h3>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span className={`text-[11px] px-2.5 py-1 rounded-full border flex items-center gap-1.5 shadow-sm ${badgeClasses}`}>
              {timeDetails.isCritical10 && <Flame className="w-3.5 h-3.5 animate-bounce" />}
              {timeDetails.isWarning30 && <AlertTriangle className="w-3.5 h-3.5" />}
              {timeDetails.isOverdue && <AlertTriangle className="w-3.5 h-3.5" />}
              {!isBooked && <CheckCircle2 className="w-3.5 h-3.5 text-lime-700 dark:text-emerald-400" />}
              {isBooked && !timeDetails.isStarted && <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
              <span>{timeDetails.statusLabel}</span>
            </span>

            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              <Users className="w-3 h-3 text-slate-400" />
              <span>Up to {room.capacity} seats</span>
            </div>
          </div>
        </div>

        {/* Dynamic Booking Details or Unbooked State */}
        {isBooked ? (
          <div className="mt-3.5 pt-3.5 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
            
            {/* Company & Meeting Title */}
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 tracking-wide">
                  <Briefcase className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  {room.currentBooking.company}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                  <Users className="w-3 h-3" />
                  {room.currentBooking.attendees} in room
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 font-medium line-clamp-1">
                {room.currentBooking.title}
              </p>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
                <div><span className="text-slate-400 dark:text-slate-500">Host:</span> {room.currentBooking.organizer}</div>
                {room.currentBooking.googleCalendarSynced && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900/40">
                    <Calendar className="w-2.5 h-2.5" />
                    <span>Google Cal</span>
                  </span>
                )}
              </div>
            </div>

            {/* If meeting is live in-session */}
            {timeDetails.isStarted ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                    <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    {timeDetails.startTimeFormatted} - {timeDetails.endTimeFormatted}
                  </span>
                  <span className={`font-mono font-bold ${
                    timeDetails.isCritical10 
                      ? 'text-red-600 dark:text-red-400 animate-pulse' 
                      : timeDetails.isWarning30 
                      ? 'text-amber-700 dark:text-amber-400 font-black' 
                      : 'text-slate-800 dark:text-slate-200'
                  }`}>
                    {timeDetails.remainingFormatted} left
                  </span>
                </div>

                {/* If session started late, display notification of fixed scheduled end */}
                {timeDetails.isLateStart && (
                  <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-700/50 flex items-center justify-between">
                    <span>Started late at {timeDetails.actualStartTimeFormatted}</span>
                    <span>Ends strictly at {timeDetails.endTimeFormatted}</span>
                  </div>
                )}

                {/* Progress bar */}
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700/60">
                  <div 
                    className={`h-full rounded-full bg-gradient-to-r ${progressBarColor} transition-all duration-300`}
                    style={{ width: `${timeDetails.progressPercent}%` }}
                  />
                </div>

                {/* Specific Warning Alerts Notice */}
                {timeDetails.isCritical10 && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-red-100 text-red-950 border border-red-300 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-[11px] font-bold mt-1">
                    <span className="flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-red-600 dark:text-red-400 animate-bounce" />
                      <strong>Urgent Alert:</strong> Only 10m left!
                    </span>
                    <span className="font-mono">{timeDetails.remainingMinutes} min left</span>
                  </div>
                )}

                {timeDetails.isWarning30 && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-amber-100 text-amber-950 border border-amber-300 dark:bg-amber-950/50 dark:border-amber-500/40 dark:text-amber-200 text-[11px] font-bold mt-1">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <strong>Wrap-up Stage:</strong> 30m remaining
                    </span>
                    <span className="font-mono">{timeDetails.remainingMinutes} min left</span>
                  </div>
                )}
              </div>
            ) : (
              /* If NOT started yet: Show that meeting is reserved & awaits manual start */
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-amber-950 dark:text-amber-200">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div>
                    <span className="font-bold block">Scheduled: {timeDetails.startTimeFormatted} - {timeDetails.endTimeFormatted}</span>
                    <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                      {timeDetails.isLate 
                        ? `Client late • Slot ends strictly at ${timeDetails.endTimeFormatted}` 
                        : 'Reserved • Click Start to begin'}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold bg-amber-200/80 dark:bg-amber-900/60 px-2 py-0.5 rounded text-amber-950 dark:text-amber-100">
                  {timeDetails.isLate ? 'Late Arrival' : 'Not Started'}
                </span>
              </div>
            )}

            {/* Next upcoming booking preview if exists */}
            {room.upcomingBookings && room.upcomingBookings.length > 0 && (
              <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between bg-slate-50 dark:bg-slate-800/40 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="flex items-center gap-1">
                  <CalendarDays className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                  <span>Next: {room.upcomingBookings[0].company}</span>
                </span>
                <span className="font-mono text-slate-600 dark:text-slate-400 font-semibold">
                  {new Date(room.upcomingBookings[0].startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}

          </div>
        ) : (
          /* UNBOOKED / AVAILABLE ROOM STATE */
          <div className="mt-3.5 pt-3.5 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
            <div className="p-4 rounded-xl bg-lime-50/60 border border-lime-200 dark:bg-emerald-950/20 dark:border-emerald-500/20 flex flex-col items-center justify-center text-center">
              <div className="h-10 w-10 rounded-full bg-lime-200/60 dark:bg-emerald-500/10 flex items-center justify-center text-lime-800 dark:text-emerald-400 mb-2">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-emerald-300">Room Ready & Vacant</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Ready for walk-in or reserved session.
              </p>
            </div>

            {/* Upcoming booking preview */}
            {room.upcomingBookings && room.upcomingBookings.length > 0 ? (
              <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-slate-400 dark:text-slate-500 font-bold text-[10px] uppercase tracking-wider">Upcoming Today</div>
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span className="font-bold text-slate-900 dark:text-white">{room.upcomingBookings[0].company}</span>
                  <span className="font-mono text-slate-600 dark:text-slate-400 font-semibold">
                    {new Date(room.upcomingBookings[0].startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 dark:text-slate-500 text-center py-1">
                No subsequent bookings for today
              </div>
            )}
          </div>
        )}

        {/* Amenities Pills */}
        <div className="flex flex-wrap gap-1 mt-3.5">
          {room.amenities.slice(0, 3).map((amenity, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/50">
              {amenity}
            </span>
          ))}
          {room.amenities.length > 3 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/40 text-slate-500 dark:text-slate-500">
              +{room.amenities.length - 3}
            </span>
          )}
        </div>
      </div>

      {/* Footer Controls: Admin Action Buttons */}
      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onOpenDetailsModal(room)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition"
            title="View Full Room Schedule & Details"
          >
            <Info className="w-4 h-4" />
          </button>

          {isBooked && onOpenEditModal && (
            <button
              onClick={() => onOpenEditModal(room)}
              className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:text-amber-300 dark:hover:bg-amber-950/30 transition"
              title="Edit Reservation or Transfer Room (Equipment Contingency)"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}
        </div>

        {isBooked ? (
          timeDetails.isStarted ? (
            /* Active Live Session Controls */
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onNotifyRoom(room)}
                title="Ping room tablet with reminder chime"
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-transparent transition"
              >
                <Bell className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              </button>

              <button
                onClick={() => onExtendBooking(room.id, 15)}
                title="Extend session by 15 minutes"
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 dark:border-amber-500/30 transition flex items-center gap-1"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>+15m</span>
              </button>

              <button
                onClick={() => onEndBooking(room.id)}
                title="End session and release room"
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 dark:bg-red-500/10 dark:hover:bg-red-500/20 dark:text-red-400 dark:border-red-500/30 transition flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>End</span>
              </button>
            </div>
          ) : (
            /* Booked but NOT started yet: Show manual Start button! */
            <div className="flex items-center gap-2 w-full">
              <button
                onClick={() => onStartBooking(room.id)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-sm shadow-lime-500/20 border border-[#b8ce35]"
                title="Start this meeting manually now"
              >
                <Play className="w-3.5 h-3.5 text-slate-950 fill-current" />
                <span>Start</span>
              </button>

              <button
                onClick={() => onEndBooking(room.id)}
                className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 border border-slate-200 dark:border-slate-700 transition"
                title="Cancel / release this booking"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        ) : (
          /* Vacant / Unbooked: Start button (opens modal to set up and start) */
          <button
            onClick={() => onOpenBookingModal(room)}
            className="w-full py-2 px-3 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-sm shadow-lime-500/20 border border-[#b8ce35]"
          >
            <Play className="w-3.5 h-3.5 text-slate-950 fill-current" />
            <span>Start</span>
          </button>
        )}
      </div>

      {/* ── Recent Session History ── */}
      {room.sessionHistory && room.sessionHistory.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/60">
          <div className="flex items-center gap-1.5 mb-2">
            <History className="w-3 h-3 text-slate-400 dark:text-slate-500" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Recent History
            </span>
          </div>
          <div className="space-y-1.5">
            {room.sessionHistory.slice(0, 3).map((entry) => {
              const start = new Date(entry.actualStart);
              const end = new Date(entry.actualEnd);
              const fmt = (d) =>
                d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 dark:bg-slate-800/40 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/40"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">{entry.company}</span>
                    <span className="text-slate-500 dark:text-slate-400">{entry.organizer} &bull; {fmt(start)} – {fmt(end)}</span>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                    {entry.durationMinutes}m
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
