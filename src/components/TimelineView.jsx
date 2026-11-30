import React from 'react';
import { Calendar, Briefcase } from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';

export default function TimelineView({
  rooms,
  currentTime,
  isViewingToday = true,
  selectedDateFormatted = 'Today',
  onSelectRoom
}) {
  // Timeline hours from 08:00 to 20:00 (12 hour span)
  const startOfDayHour = 8;
  const totalHours = 12;
  const hours = Array.from({ length: totalHours }, (_, i) => i + startOfDayHour);

  const getPercentFromTime = (date) => {
    const d = new Date(date);
    const h = d.getHours() + d.getMinutes() / 60;
    const clamped = Math.max(startOfDayHour, Math.min(startOfDayHour + totalHours, h));
    return ((clamped - startOfDayHour) / totalHours) * 100;
  };

  const getSpanStyle = (startTime, endTime) => {
    const left = getPercentFromTime(startTime);
    const right = getPercentFromTime(endTime);
    const width = Math.max(3, right - left);
    return {
      left: `${Math.min(97, left)}%`,
      width: `${Math.min(100 - left, width)}%`
    };
  };

  const currentPercent = getPercentFromTime(currentTime);
  const currentHour = currentTime.getHours() + currentTime.getMinutes() / 60;
  const showNowNeedle = isViewingToday && currentHour >= startOfDayHour && currentHour <= startOfDayHour + totalHours;

  return (
    <div className="bg-white dark:bg-neutral-950/90 border border-slate-200 dark:border-neutral-800 rounded-3xl p-5 lg:p-7 shadow-sm dark:shadow-xl overflow-x-auto">

      {/* Title & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#8fae12] dark:text-[#d4eb52]" />
            <span>
              {isViewingToday
                ? "Today's Google Calendar Schedule"
                : `Google Calendar Schedule — ${selectedDateFormatted}`}
            </span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            Synced directly from each room&apos;s Google Calendar Public URL.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-neutral-400 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            <span>Scheduled / Active</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <span>30m Warning</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            <span>10m Critical</span>
          </div>
        </div>
      </div>

      {/* Timeline Chart Container */}
      <div className="min-w-[820px] relative">

        {/* Hour Header Bar */}
        <div className="flex items-center border-b border-slate-200 dark:border-neutral-800 pb-2.5 text-xs text-slate-500 dark:text-neutral-400 font-mono">
          <div className="w-60 shrink-0 pr-4 text-[11px] font-sans font-bold uppercase tracking-wider text-slate-400">
            Room
          </div>
          <div className="flex-1 grid grid-cols-12">
            {hours.map(hour => (
              <div key={hour} className="text-left pl-1 font-bold">
                {hour.toString().padStart(2, '0')}:00
              </div>
            ))}
          </div>
        </div>

        {/* Room Rows */}
        <div className="divide-y divide-slate-100 dark:divide-neutral-800/60 mt-2 relative">
          {rooms.map(room => {
            const timeDetails = getRoomTimeDetails(room, currentTime);
            const isBookedNow = isViewingToday && !!room.currentBooking;
            const otherEvents = room.upcomingBookings || [];

            return (
              <div key={room.id} className="py-3 flex items-center group hover:bg-slate-50 dark:hover:bg-neutral-900/30 transition rounded-xl px-2">

                {/* Room Info Left Column */}
                <div
                  onClick={() => onSelectRoom(room)}
                  className="w-60 shrink-0 pr-4 cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-neutral-300 px-1.5 py-0.5 bg-slate-100 dark:bg-neutral-900 rounded border border-slate-200 dark:border-transparent">
                      {room.code}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-[#718c06] dark:group-hover:text-[#d4eb52] transition truncate">
                      {room.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 flex items-center gap-2 font-medium">
                    <span className="truncate">{room.floor}</span>
                    <span>•</span>
                    <span>{room.capacity} seats</span>
                  </div>
                </div>

                {/* Timeline Bar Track */}
                <div className="flex-1 relative h-10 bg-slate-100/70 dark:bg-black/60 rounded-xl border border-slate-200 dark:border-neutral-800 overflow-hidden flex items-center">

                  {/* Grid hour guides */}
                  <div className="absolute inset-0 grid grid-cols-12 pointer-events-none">
                    {hours.map(h => (
                      <div key={h} className="border-r border-slate-200/80 dark:border-neutral-800/40 h-full" />
                    ))}
                  </div>

                  {/* Current Time Needle inside track */}
                  {showNowNeedle && (
                    <div
                      className="absolute top-0 bottom-0 z-20 pointer-events-none"
                      style={{ left: `${currentPercent}%` }}
                    >
                      <div className="w-0.5 h-full bg-[#96b810] dark:bg-emerald-400 shadow-[0_0_8px_rgba(212,235,82,0.9)]" />
                    </div>
                  )}

                  {/* Active Booking Block (Today) */}
                  {isBookedNow && (
                    <div
                      onClick={() => onSelectRoom(room)}
                      className={`absolute h-8 rounded-lg cursor-pointer transition-all shadow-md flex items-center px-2.5 overflow-hidden text-xs font-bold z-10 ${
                        timeDetails.isOverdue || timeDetails.isCritical10
                          ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white warning-10-card'
                          : timeDetails.isWarning30
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black warning-30-card'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      }`}
                      style={getSpanStyle(room.currentBooking.startTime, room.currentBooking.endTime)}
                      title={`${room.currentBooking.title || room.currentBooking.company} (${timeDetails.remainingFormatted} left)`}
                    >
                      <span className="truncate flex items-center gap-1">
                        <Briefcase className="w-3 h-3 shrink-0" />
                        <span className="truncate">{room.currentBooking.title || room.currentBooking.company}</span>
                      </span>
                    </div>
                  )}

                  {/* Upcoming / Selected Date Events */}
                  {otherEvents.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => onSelectRoom(room)}
                      className="absolute h-7 rounded-lg cursor-pointer bg-blue-100/90 dark:bg-blue-900/50 border border-blue-300 dark:border-blue-700 text-blue-950 dark:text-blue-100 text-[11px] font-bold flex items-center px-2 truncate shadow-sm hover:brightness-95 transition z-10"
                      style={getSpanStyle(ev.startTime, ev.endTime)}
                      title={`${ev.title || ev.company} (${new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`}
                    >
                      <span className="truncate">{ev.title || ev.company}</span>
                    </div>
                  ))}

                  {/* Unbooked Empty State */}
                  {!isBookedNow && otherEvents.length === 0 && (
                    <div className="text-[11px] text-[#718c06] dark:text-[#d4eb52] font-bold ml-3 flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8fae12] dark:bg-emerald-400" />
                      <span>No events scheduled</span>
                    </div>
                  )}

                </div>

              </div>
            );
          })}
        </div>

      </div>

    </div>
  );
}
