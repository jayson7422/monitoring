import React, { useState } from 'react';
import { X, Building2, Users, CheckCircle2, ArrowRight, Sparkles, Filter } from 'lucide-react';

export default function SelectRoomModal({
  isOpen,
  onClose,
  rooms,
  onSelectRoom
}) {
  if (!isOpen) return null;

  const [filterType, setFilterType] = useState('all'); // 'all', 'available', 'large'

  const filteredRooms = rooms.filter(room => {
    const isAvailable = !room.currentBooking;
    if (filterType === 'available') return isAvailable;
    if (filterType === 'large') return room.capacity >= 10;
    return true;
  });

  const availableCount = rooms.filter(r => !r.currentBooking).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#d4eb52] border border-[#b8ce35] flex items-center justify-center text-slate-950 font-bold shadow-sm">
              <Building2 className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Select Meeting Room
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose an available space to immediately open its booking form ({availableCount} currently free)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Filters */}
        <div className="px-6 pt-4 pb-2 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
              filterType === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            All Spaces ({rooms.length})
          </button>
          <button
            onClick={() => setFilterType('available')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
              filterType === 'available'
                ? 'bg-[#d4eb52] text-slate-950 border border-[#b8ce35]'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            Available Now ({availableCount})
          </button>
          <button
            onClick={() => setFilterType('large')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
              filterType === 'large'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            Large Suites (10+ seats)
          </button>
        </div>

        {/* Rooms Grid / List */}
        <div className="p-6 space-y-3 overflow-y-auto">
          {filteredRooms.map(room => {
            const isAvailable = !room.currentBooking;
            return (
              <div
                key={room.id}
                onClick={() => {
                  onSelectRoom(room);
                }}
                className={`group p-4 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isAvailable
                    ? 'bg-white hover:bg-lime-50/50 dark:bg-slate-850 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 hover:border-[#b8ce35] shadow-sm hover:shadow-md'
                    : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 mt-0.5"
                    style={{ backgroundColor: `${room.color}20`, color: room.color }}
                  >
                    {room.code.split('-')[1] || room.code}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {room.code}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {room.floor}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1 group-hover:text-[#769305] dark:group-hover:text-lime-400 transition">
                      {room.name}
                    </h4>

                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        Up to {room.capacity} seats
                      </span>
                      <span>•</span>
                      <span>{room.type}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                      isAvailable
                        ? 'bg-lime-100 text-lime-900 border-lime-300 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30'
                        : 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30'
                    }`}
                  >
                    {isAvailable ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-lime-700 dark:text-emerald-400" />
                        <span>Available Now</span>
                      </>
                    ) : (
                      <>
                        <span>Reserved: {room.currentBooking?.company}</span>
                      </>
                    )}
                  </span>

                  <button
                    type="button"
                    className="px-3.5 py-1.5 rounded-xl bg-[#d4eb52] group-hover:bg-[#c5db40] text-slate-950 font-bold text-xs flex items-center gap-1 border border-[#b8ce35] shadow-sm transition"
                  >
                    <span>Proceed to Book</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-950 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}
