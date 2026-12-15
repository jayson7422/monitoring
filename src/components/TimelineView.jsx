import React, { useMemo } from 'react';
import { CalendarRange } from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';

const PREFERRED_FLOOR_ORDER = [
  'Launchpad Coworking (LP1)',
  'Launchpad Suite (LP3)',
  'LPOG (One Griffinstone)',
  'Team Launchpad'
];

const ROOM_CODE_ORDER = [
  'LP1-RR',
  'LP1-ES',
  'LP3-A1',
  'LP3-A2',
  'LP3-COMB',
  'LPOG-MR1',
  'LPOG-MR2',
  'LPOG-COMB'
];

export default function TimelineView({
  rooms,
  currentTime,
  isViewingToday = true,
  selectedDateFormatted = 'Today',
  onSelectRoom
}) {
  // Timeline hours from 08:00 to 19:00 (12-hour span)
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

  // Group and sort rooms strictly by location and exact room code order
  const groupedLocations = useMemo(() => {
    const groupsMap = new Map();

    rooms.forEach(room => {
      const floorKey = room.floor || 'Other';
      if (!groupsMap.has(floorKey)) groupsMap.set(floorKey, []);
      groupsMap.get(floorKey).push(room);
    });

    const orderedFloorKeys = [
      ...PREFERRED_FLOOR_ORDER.filter(k => groupsMap.has(k)),
      ...Array.from(groupsMap.keys()).filter(k => !PREFERRED_FLOOR_ORDER.includes(k))
    ];

    return orderedFloorKeys.map(floorName => {
      const sortedRooms = [...(groupsMap.get(floorName) || [])].sort((a, b) => {
        const aIdx = ROOM_CODE_ORDER.indexOf((a.code || '').toUpperCase());
        const bIdx = ROOM_CODE_ORDER.indexOf((b.code || '').toUpperCase());
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return (a.shortName || a.name).localeCompare(b.shortName || b.name);
      });
      return { floorName, rooms: sortedRooms };
    });
  }, [rooms]);

  return (
    <section
      aria-label="Room schedule timeline"
      className="bg-surface border border-line rounded-lg overflow-hidden"
    >
      {/* Header & Legend */}
      <div className="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-4 bg-elevated">
        <div>
          <h2 className="text-sm font-bold text-ink flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-launchpad-olive dark:text-launchpad-lime" aria-hidden="true" />
            <span>
              {isViewingToday
                ? "Today's Schedule"
                : `Schedule — ${selectedDateFormatted}`}
            </span>
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            08:00 – 20:00 synced from per-room Google Calendar feeds
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-600 dark:bg-sky-400" aria-hidden="true" />
            <span>In Session</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
            <span>Upcoming / 30m</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-600 dark:bg-rose-400" aria-hidden="true" />
            <span>Late / 10m Final</span>
          </span>
        </div>
      </div>

      {/* Scrollable Swiss Timetable */}
      <div className="overflow-x-auto">
        <div className="min-w-[820px]">
          {/* Hour Header Row */}
          <div className="flex items-center border-b border-line bg-surface text-xs font-mono text-ink-muted">
            <div className="w-56 shrink-0 px-4 py-2.5 font-sans font-semibold text-ink-secondary border-r border-line">
              Room
            </div>
            <div className="flex-1 grid grid-cols-12">
              {hours.map(hour => (
                <div key={hour} className="px-2 py-2.5 border-r border-line/60 last:border-r-0 tabular-nums">
                  {hour.toString().padStart(2, '0')}:00
                </div>
              ))}
            </div>
          </div>

          {/* Grouped Location Sections */}
          <div className="divide-y divide-line">
            {groupedLocations.map(({ floorName, rooms: floorRooms }) => (
              <div key={floorName}>
                {/* Location Group Subheader */}
                <div className="px-4 py-2 bg-subtle/80 border-b border-line flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                    {floorName}
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {floorRooms.length} {floorRooms.length === 1 ? 'room' : 'rooms'}
                  </span>
                </div>

                {/* Stacked Room Rows */}
                <div className="divide-y divide-line">
                  {floorRooms.map(room => {
                    const timeDetails = getRoomTimeDetails(room, currentTime);
                    const isBookedNow = isViewingToday && !!room.currentBooking;
                    const otherEvents = room.upcomingBookings || [];

                    return (
                      <div key={room.id} className="flex items-stretch hover:bg-subtle/35 transition-colors">
                        {/* Left Room Column */}
                        <button
                          type="button"
                          onClick={() => onSelectRoom(room)}
                          className="w-56 shrink-0 px-4 py-3 text-left border-r border-line group"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-ink-muted shrink-0">
                              {room.code}
                            </span>
                            <span className="text-xs font-bold text-ink group-hover:text-launchpad-olive dark:group-hover:text-launchpad-lime truncate">
                              {room.shortName || room.name}
                            </span>
                          </div>
                          <div className="text-xs text-ink-muted mt-0.5 font-mono tabular-nums">
                            {room.capacity} seats
                          </div>
                        </button>

                        {/* Timeline Track */}
                        <div className="flex-1 relative min-h-[3.25rem] flex items-center">
                          {/* Vertical Hour Gridlines */}
                          <div className="absolute inset-0 grid grid-cols-12 pointer-events-none">
                            {hours.map(h => (
                              <div key={h} className="border-r border-line/50 last:border-r-0 h-full" />
                            ))}
                          </div>

                          {/* Current Time Needle */}
                          {showNowNeedle && (
                            <div
                              aria-hidden="true"
                              className="absolute top-0 bottom-0 z-20 pointer-events-none"
                              style={{ left: `${currentPercent}%` }}
                            >
                              <div className="w-[2px] h-full bg-launchpad-olive dark:bg-launchpad-lime relative">
                                <span className="absolute -top-1 -left-[3px] h-2 w-2 rounded-full bg-launchpad-olive dark:bg-launchpad-lime" />
                              </div>
                            </div>
                          )}

                          {/* Active Booking Block */}
                          {isBookedNow && (
                            <button
                              type="button"
                              onClick={() => onSelectRoom(room)}
                              className={`absolute h-8 rounded px-2.5 flex items-center text-xs font-semibold overflow-hidden z-10 border ${
                                timeDetails.isClientLate || timeDetails.isOverdue || timeDetails.isCritical10
                                  ? 'bg-rose-600 text-white border-rose-700'
                                  : timeDetails.isWarning30
                                  ? 'bg-amber-500 text-[#16180c] border-amber-600'
                                  : 'bg-sky-600 text-white border-sky-700'
                              }`}
                              style={getSpanStyle(room.currentBooking.startTime, room.currentBooking.endTime)}
                              title={`${room.currentBooking.title || room.currentBooking.company} (${timeDetails.remainingFormatted} left)`}
                            >
                              <span className="truncate">
                                {room.currentBooking.title || room.currentBooking.company}
                              </span>
                            </button>
                          )}

                          {/* Upcoming / Selected Date Events */}
                          {otherEvents.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => onSelectRoom(room)}
                              className="absolute h-7 rounded px-2 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 text-xs font-medium flex items-center truncate hover:bg-amber-100 dark:hover:bg-amber-900/50 z-10"
                              style={getSpanStyle(ev.startTime, ev.endTime)}
                              title={`${ev.title || ev.company} (${new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`}
                            >
                              <span className="truncate">{ev.title || ev.company}</span>
                            </button>
                          ))}

                          {/* Empty Track State */}
                          {!isBookedNow && otherEvents.length === 0 && (
                            <span className="text-xs text-ink-muted pl-3">
                              Unbooked
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
