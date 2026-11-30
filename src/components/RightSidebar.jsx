import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Settings2
} from 'lucide-react';
import AdminMetrics from './AdminMetrics';

export default function RightSidebar({
  isCalendarConnected,
  linkedRoomsCount,
  lastSyncTime,
  isViewingToday,
  selectedDateFormatted,
  selectedDate,
  setSelectedDate,
  shiftSelectedDate,
  todayDateStr,
  onSyncNow,
  isSyncing,
  onOpenCalendarSettings,
  totalRooms,
  occupiedCount,
  availableCount,
  warningCount30,
  criticalCount10,
  activeFilter,
  setActiveFilter
}) {
  return (
    <aside className="w-full xl:w-80 shrink-0 bg-white/60 dark:bg-neutral-950/60 border-t xl:border-t-0 xl:border-l border-slate-200/80 dark:border-neutral-800">
      <div className="xl:sticky xl:top-16 xl:max-h-[calc(100vh-4rem)] overflow-y-auto p-4 lg:p-5 space-y-5">

        {/* Google Calendar Sync & Date Selector Card */}
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl p-4 shadow-sm space-y-3.5">
          <div className="flex items-start gap-2.5">
            <div className={`flex items-center justify-center shrink-0 mt-0.5 ${
              isCalendarConnected
                ? 'text-emerald-600 dark:text-[#d4eb52]'
                : 'text-amber-600 dark:text-amber-400'
            }`}>
              {isCalendarConnected ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
            </div>

            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                {isCalendarConnected
                  ? `Google Calendar Sync (${linkedRoomsCount} Active)`
                  : 'No Calendars Linked'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                {lastSyncTime
                  ? `Synced ${new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                  : isViewingToday
                  ? 'Live monitoring for today'
                  : `Viewing ${selectedDateFormatted}`}
              </div>
            </div>
          </div>

          {/* Date Picker */}
          <div className="flex items-center justify-between bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-xl p-1">
            <button
              onClick={() => shiftSelectedDate(-1)}
              className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-neutral-800 text-slate-600 dark:text-neutral-300 transition"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="bg-transparent px-1 py-1 text-xs font-bold text-slate-800 dark:text-white focus:outline-none cursor-pointer text-center"
              title="Select date to fetch Google Calendar bookings"
            />

            <button
              onClick={() => shiftSelectedDate(1)}
              className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-neutral-800 text-slate-600 dark:text-neutral-300 transition"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {!isViewingToday && (
            <button
              onClick={() => setSelectedDate(todayDateStr)}
              className="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-xs font-bold text-slate-700 dark:text-neutral-200 transition"
            >
              Back to Today
            </button>
          )}

          {/* Refresh & Configure URLs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onSyncNow}
              disabled={isSyncing}
              className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-xs font-bold text-slate-800 dark:text-white transition flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing' : 'Refresh'}</span>
            </button>

            <button
              onClick={onOpenCalendarSettings}
              className="py-2 px-2.5 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs border border-[#b8ce35] transition flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>URLs</span>
            </button>
          </div>
        </div>

        {/* Room Status Overview Metrics (only when at least 1 room is linked) */}
        {linkedRoomsCount > 0 && (
          <div className="space-y-2.5">
            <div className="px-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-neutral-500">
              Live Overview
            </div>
            <AdminMetrics
              totalRooms={totalRooms}
              occupiedCount={occupiedCount}
              availableCount={availableCount}
              warningCount30={warningCount30}
              criticalCount10={criticalCount10}
              isViewingToday={isViewingToday}
              activeFilter={activeFilter}
              setActiveFilter={setActiveFilter}
              layout="sidebar"
            />
          </div>
        )}

      </div>
    </aside>
  );
}
