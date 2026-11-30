import React, { useState, useMemo } from 'react';
import { 
  Building, 
  MapPin, 
  Layers 
} from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';

export default function FloorPlanView({ 
  rooms, 
  currentTime, 
  isViewingToday = true,
  onSelectRoom
}) {
  const [selectedFloor, setSelectedFloor] = useState('All');

  const floorList = useMemo(() => {
    return Array.from(new Set(rooms.map(r => r.floor)));
  }, [rooms]);

  const floors = ['All', ...floorList];

  // Group rooms by floor / location
  const roomsByFloor = useMemo(() => {
    const acc = {};
    floorList.forEach(f => {
      acc[f] = rooms.filter(r => r.floor === f);
    });
    return acc;
  }, [rooms, floorList]);

  const displayFloors = selectedFloor === 'All' ? floorList : [selectedFloor];

  return (
    <div className="space-y-6">
      
      {/* Location / Suite Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-neutral-950/90 border border-slate-200 dark:border-neutral-800 p-3.5 rounded-2xl shadow-sm dark:shadow-none">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#8fae12] dark:text-[#d4eb52]" />
          <span className="text-xs font-bold text-slate-700 dark:text-neutral-300 uppercase tracking-wider">Select Location / Suite</span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-neutral-900/80 p-1 rounded-xl border border-slate-200 dark:border-neutral-800/60">
          {floors.map(floor => (
            <button
              key={floor}
              onClick={() => setSelectedFloor(floor)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                selectedFloor === floor 
                  ? 'bg-[#d4eb52] text-slate-950 shadow-sm border border-[#b8ce35] dark:bg-[#d4eb52] dark:text-neutral-950 dark:border-transparent' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800/50'
              }`}
            >
              {floor === 'All' ? 'All Locations' : floor}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-neutral-400 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#8fae12] dark:bg-emerald-500"></span>
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-sky-500"></span>
            <span>Occupied</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-amber-500 animate-pulse"></span>
            <span className="text-amber-800 dark:text-amber-300 font-bold">30m Warning</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-500 animate-ping"></span>
            <span className="text-red-700 dark:text-red-400 font-bold">10m Alert</span>
          </div>
        </div>
      </div>

      {/* Render Locations */}
      <div className="space-y-6">
        {displayFloors.map(floorName => {
          const floorRooms = roomsByFloor[floorName] || [];
          return (
            <div 
              key={floorName}
              className="bg-white dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 rounded-3xl p-6 relative overflow-hidden shadow-sm dark:shadow-none"
            >
              {/* Floor Header */}
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-200 dark:border-neutral-800">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-lime-100 text-lime-900 border border-lime-300 dark:bg-[#d4eb52]/10 dark:border-[#d4eb52]/20 flex items-center justify-center dark:text-[#d4eb52]">
                    <Building className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{floorName}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                      {floorRooms.length} Meeting Spaces • Live Spatial View
                    </p>
                  </div>
                </div>

                <span className="text-xs font-mono font-semibold text-slate-700 dark:text-neutral-400 bg-slate-100 dark:bg-neutral-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-800">
                  {floorRooms.filter(r => r.currentBooking).length} In Session / {floorRooms.length} Total
                </span>
              </div>

              {/* Spatial Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {floorRooms.map(room => {
                  const timeDetails = getRoomTimeDetails(room, currentTime);
                  const isBooked = !!room.currentBooking;

                  let borderClass = 'border-slate-200 bg-slate-50/80 dark:border-neutral-800 dark:bg-neutral-900/60';
                  let glowClass = '';
                  let statusBadge = 'bg-lime-100 text-lime-900 border-lime-300 dark:bg-[#d4eb52]/15 dark:text-[#d4eb52] dark:border-[#d4eb52]/30';

                  if (isBooked) {
                    if (timeDetails.isStarted) {
                      if (timeDetails.isOverdue || timeDetails.isCritical10) {
                        borderClass = 'border-red-400 bg-red-50/40 dark:border-red-500 dark:bg-red-950/30';
                        glowClass = 'warning-10-card';
                        statusBadge = 'bg-red-600 text-white font-bold animate-pulse';
                      } else if (timeDetails.isWarning30) {
                        borderClass = 'border-amber-400 bg-amber-50/30 dark:border-amber-500 dark:bg-amber-950/25';
                        glowClass = 'warning-30-card';
                        statusBadge = 'bg-amber-400 text-slate-950 font-black';
                      } else {
                        borderClass = 'border-sky-300 bg-sky-50/30 dark:border-sky-500/50 dark:bg-sky-950/20';
                        statusBadge = 'bg-sky-100 text-sky-800 border-sky-300 font-bold dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30';
                      }
                    } else {
                      borderClass = 'border-amber-300 bg-amber-50/20 dark:border-amber-700/50 dark:bg-amber-950/20';
                      statusBadge = 'bg-amber-100 text-amber-950 border-amber-300 font-bold dark:bg-amber-500/20 dark:text-amber-300';
                    }
                  }

                  return (
                    <div
                      key={room.id}
                      onClick={() => onSelectRoom(room)}
                      className={`rounded-2xl border-2 p-4 cursor-pointer transition-all duration-300 hover:scale-[1.02] shadow-sm hover:shadow-md flex flex-col justify-between ${borderClass} ${glowClass}`}
                    >
                      <div>
                        {/* Room code & Zone */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-xs font-bold text-slate-700 dark:text-neutral-300 px-2 py-0.5 rounded bg-slate-200/70 dark:bg-neutral-900 border border-slate-300 dark:border-transparent">
                            {room.code}
                          </span>
                          <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${statusBadge}`}>
                            {timeDetails.statusLabel}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">{room.name}</h4>
                        <div className="text-[11px] text-slate-500 dark:text-neutral-400 flex items-center gap-1.5 mt-1 font-medium">
                          <MapPin className="w-3 h-3 text-slate-400 dark:text-neutral-500" />
                          <span>{room.zone}</span>
                          <span>•</span>
                          <span>{room.capacity} seats</span>
                        </div>

                        {/* Interactive Status Display */}
                        {isBooked ? (
                          timeDetails.isStarted ? (
                            <div className="mt-3 p-2.5 rounded-xl bg-white dark:bg-neutral-950/80 border border-slate-200 dark:border-neutral-800/60 space-y-1.5 shadow-sm">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                🏢 {room.currentBooking.company}
                              </div>
                              <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-neutral-300">
                                <span>Ends: {timeDetails.endTimeFormatted}</span>
                                <span className={`font-bold ${
                                  timeDetails.isCritical10 
                                    ? 'text-red-600 dark:text-red-400' 
                                    : timeDetails.isWarning30 
                                    ? 'text-amber-700 dark:text-amber-400 font-black' 
                                    : 'text-slate-800 dark:text-neutral-200'
                                }`}>
                                  {timeDetails.remainingFormatted}
                                </span>
                              </div>

                              {/* Progress Indicator */}
                              <div className="h-1.5 w-full bg-slate-100 dark:bg-neutral-900 rounded-full overflow-hidden border border-slate-200 dark:border-transparent">
                                <div 
                                  className={`h-full ${timeDetails.isCritical10 ? 'bg-red-500' : timeDetails.isWarning30 ? 'bg-amber-500' : 'bg-sky-500'}`}
                                  style={{ width: `${timeDetails.progressPercent}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 space-y-1">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                🏢 {room.currentBooking.company}
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-amber-900 dark:text-amber-300 font-medium">
                                <span>Sched: {timeDetails.startTimeFormatted}</span>
                                <span className="font-bold">Awaiting Start</span>
                              </div>
                            </div>
                          )
                        ) : (
                          <div className="mt-3 p-2.5 rounded-xl bg-lime-50/60 border border-lime-200 dark:bg-[#d4eb52]/10 dark:border-[#d4eb52]/20 text-center">
                            <span className="text-[11px] font-bold text-lime-900 dark:text-[#d4eb52]">
                              Vacant & Ready
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-200 dark:border-neutral-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400">
                        <span className="truncate">{room.type}</span>
                        <span className="text-[#718c06] dark:text-[#d4eb52] font-bold hover:underline">
                          Inspect &rarr;
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
}
