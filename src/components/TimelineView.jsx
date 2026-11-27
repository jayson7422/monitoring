import React from 'react';
import { Calendar, Briefcase } from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';

export default function TimelineView({ 
  rooms, 
  currentTime, 
  onSelectRoom, 
  onOpenBookingModal 
}) {
  // Timeline hours from 08:00 to 20:00 (12 hour span)
  const hours = Array.from({ length: 12 }, (_, i) => i + 8);

  const startOfDayHour = 8;
  const totalHours = 12;

  // Compute position percentage along the horizontal timeline
  const getPercentFromTime = (date) => {
    const d = new Date(date);
    const h = d.getHours() + d.getMinutes() / 60;
    const clamped = Math.max(startOfDayHour, Math.min(startOfDayHour + totalHours, h));
    return ((clamped - startOfDayHour) / totalHours) * 100;
  };

  const currentPercent = getPercentFromTime(currentTime);

  return (
    <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 lg:p-7 shadow-sm dark:shadow-xl overflow-x-auto">
      
      {/* Title & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#8fae12] dark:text-emerald-400" />
            <span>Today's Meeting Schedule & Timeline Trajectory</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time tracking across all Launchpad rooms, occupied windows, and warning thresholds.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#8fae12] dark:bg-emerald-500" />
            <span>Available</span>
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
      <div className="min-w-[800px] relative">
        
        {/* Hour Header Bar */}
        <div className="grid grid-cols-12 border-b border-slate-200 dark:border-slate-800 pb-2.5 text-xs text-slate-500 dark:text-slate-400 font-mono ml-60">
          {hours.map(hour => (
            <div key={hour} className="text-center font-bold">
              {hour.toString().padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* Current Time Needle */}
        {currentPercent >= 0 && currentPercent <= 100 && (
          <div 
            className="absolute top-0 bottom-0 z-30 pointer-events-none flex flex-col items-center"
            style={{ left: `calc(15rem + ${currentPercent * 0.73}%)` }}
          >
            <div className="bg-[#d4eb52] text-slate-950 font-mono text-[10px] font-black px-1.5 py-0.5 rounded shadow border border-[#b8ce35]">
              Now
            </div>
            <div className="w-0.5 h-full bg-[#96b810] dark:bg-emerald-400 shadow-[0_0_8px_rgba(212,235,82,0.8)]" />
          </div>
        )}

        {/* Room Rows */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800/60 mt-2">
          {rooms.map(room => {
            const timeDetails = getRoomTimeDetails(room, currentTime);
            const isBooked = !!room.currentBooking;

            return (
              <div key={room.id} className="py-3 flex items-center group hover:bg-slate-50 dark:hover:bg-slate-800/30 transition rounded-xl px-2">
                
                {/* Room Info Left Column */}
                <div 
                  onClick={() => onSelectRoom(room)}
                  className="w-60 shrink-0 pr-4 cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-transparent">
                      {room.code}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-[#718c06] dark:group-hover:text-emerald-400 transition truncate">
                      {room.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2 font-medium">
                    <span className="truncate">{room.floor}</span>
                    <span>•</span>
                    <span>{room.capacity} seats</span>
                  </div>
                </div>

                {/* Timeline Bar Track */}
                <div className="flex-1 relative h-10 bg-slate-100/70 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center px-1">
                  
                  {/* Grid hour guides */}
                  <div className="absolute inset-0 grid grid-cols-12 pointer-events-none">
                    {hours.map(h => (
                      <div key={h} className="border-r border-slate-200/80 dark:border-slate-800/40 h-full" />
                    ))}
                  </div>

                  {/* Active Booking Block */}
                  {isBooked && (
                    <div
                      onClick={() => onSelectRoom(room)}
                      className={`absolute h-8 rounded-lg cursor-pointer transition-all shadow-md flex items-center px-2.5 overflow-hidden text-xs font-bold ${
                        !timeDetails.isStarted
                          ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-bold border border-amber-600/30'
                          : timeDetails.isOverdue || timeDetails.isCritical10
                          ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white warning-10-card'
                          : timeDetails.isWarning30
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black warning-30-card'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      }`}
                      style={{
                        left: `${Math.max(2, Math.min(90, getPercentFromTime(room.currentBooking.startTime)))}%`,
                        width: '32%'
                      }}
                      title={`${room.currentBooking.company} (${timeDetails.isStarted ? `${timeDetails.remainingFormatted} left` : 'Awaiting Start'})`}
                    >
                      <span className="truncate flex items-center gap-1">
                        <Briefcase className="w-3 h-3 shrink-0" />
                        <span>{room.currentBooking.company}</span>
                        <span className="font-mono text-[10px] opacity-90 font-normal">
                          ({timeDetails.isStarted ? timeDetails.remainingFormatted : 'Awaiting Start'})
                        </span>
                      </span>
                    </div>
                  )}

                  {/* Upcoming Bookings Block */}
                  {room.upcomingBookings && room.upcomingBookings.map((up, idx) => (
                    <div
                      key={idx}
                      className="absolute h-6 rounded-md bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-semibold flex items-center px-2 truncate shadow-sm"
                      style={{
                        left: `${Math.max(2, Math.min(85, getPercentFromTime(up.startTime)))}%`,
                        width: '20%'
                      }}
                      title={`Upcoming: ${up.company} (${new Date(up.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`}
                    >
                      <span className="truncate">{up.company}</span>
                    </div>
                  ))}

                  {/* Unbooked Empty State */}
                  {!isBooked && (!room.upcomingBookings || room.upcomingBookings.length === 0) && (
                    <div className="text-[11px] text-[#718c06] dark:text-emerald-400 font-bold ml-3 flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8fae12] dark:bg-emerald-400" />
                      <span>Free all day</span>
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
