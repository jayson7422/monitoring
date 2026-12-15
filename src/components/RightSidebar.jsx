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
  isAdmin = false,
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
    <aside className="w-full xl:w-[304px] shrink-0 bg-surface border-t xl:border-t-0 xl:border-l border-line">
      <div className="xl:sticky xl:top-14 xl:max-h-[calc(100dvh-3.5rem)] overflow-y-auto divide-y divide-line">
        {/* Calendar Sync & Date Section */}
        <section aria-label="Calendar sync and date selection" className="p-4 lg:p-5 space-y-3.5">
          <div className="flex items-start gap-2.5">
            {isCalendarConnected ? (
              <CheckCircle2 className="w-4 h-4 text-launchpad-olive dark:text-launchpad-lime shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}

            <div className="min-w-0">
              <h2 className="text-xs font-bold text-ink leading-snug">
                {isCalendarConnected
                  ? `Calendar Sync (${linkedRoomsCount} linked)`
                  : 'No Calendars Linked'}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5 font-mono tabular-nums">
                {lastSyncTime
                  ? `Synced ${new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                  : isViewingToday
                  ? 'Live schedule for today'
                  : selectedDateFormatted}
              </p>
            </div>
          </div>

          {/* Date Stepper */}
          <div className="flex items-center justify-between bg-subtle border border-line rounded-md p-1">
            <button
              type="button"
              onClick={() => shiftSelectedDate(-1)}
              className="p-1.5 rounded hover:bg-surface text-ink-secondary hover:text-ink"
              aria-label="Previous day"
              title="Previous day"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <input
              type="date"
              aria-label="Monitor date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="bg-transparent px-1.5 py-1 text-xs font-mono font-semibold text-ink cursor-pointer text-center tabular-nums"
            />

            <button
              type="button"
              onClick={() => shiftSelectedDate(1)}
              className="p-1.5 rounded hover:bg-surface text-ink-secondary hover:text-ink"
              aria-label="Next day"
              title="Next day"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {!isViewingToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayDateStr)}
              className="w-full py-1.5 px-3 rounded-md bg-subtle hover:bg-line/70 border border-line text-xs font-semibold text-ink"
            >
              Return to Today
            </button>
          )}

          {/* Sync Actions */}
          <div className={`grid gap-2 ${isAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing}
              className="py-2 px-3 rounded-md bg-subtle hover:bg-line/70 border border-line text-xs font-semibold text-ink inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-ink-secondary ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{isSyncing ? 'Syncing' : 'Refresh'}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenCalendarSettings}
                className="py-2 px-3 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink font-bold text-xs border border-[#aebf22] inline-flex items-center justify-center gap-1.5"
              >
                <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Feeds</span>
              </button>
            )}
          </div>
        </section>

        {/* Live Telemetry Overview */}
        {linkedRoomsCount > 0 && (
          <section aria-label="Room status overview" className="p-4 lg:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted">
                Live Overview
              </h2>
              {activeFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className="text-xs font-semibold text-launchpad-olive dark:text-launchpad-lime hover:underline"
                >
                  Reset
                </button>
              )}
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
          </section>
        )}
      </div>
    </aside>
  );
}
