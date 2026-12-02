import React from 'react';
import {
  CheckCircle2,
  DoorClosed,
  AlertTriangle,
  AlertOctagon,
  Users2
} from 'lucide-react';

export default function AdminMetrics({
  totalRooms,
  occupiedCount,
  availableCount,
  warningCount30,
  criticalCount10,
  isViewingToday = true,
  activeFilter,
  setActiveFilter,
  layout = 'sidebar'
}) {
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;

  const metricRows = [
    {
      id: 'all',
      title: 'All Spaces',
      subtitle: `${occupancyRate}% ${isViewingToday ? 'live occupancy' : 'scheduled'}`,
      value: totalRooms,
      icon: DoorClosed,
      accentBar: 'bg-ink',
      iconClass: 'text-ink-secondary',
      countClass: 'text-ink'
    },
    {
      id: 'occupied',
      title: isViewingToday ? 'In Session' : 'Scheduled',
      subtitle: `${availableCount} ${isViewingToday ? 'vacant now' : 'unbooked'}`,
      value: occupiedCount,
      icon: Users2,
      accentBar: 'bg-sky-600 dark:bg-sky-400',
      iconClass: 'text-sky-600 dark:text-sky-400',
      countClass: 'text-ink'
    },
    {
      id: 'available',
      title: isViewingToday ? 'Available' : 'Unbooked All Day',
      subtitle: 'Ready for booking',
      value: availableCount,
      icon: CheckCircle2,
      accentBar: 'bg-launchpad-olive dark:bg-launchpad-lime',
      iconClass: 'text-launchpad-olive dark:text-launchpad-lime',
      countClass: 'text-ink'
    },
    {
      id: 'warning30',
      title: '30m Wrap-up',
      subtitle: 'Check for extension',
      value: warningCount30,
      icon: AlertTriangle,
      accentBar: 'bg-amber-600 dark:bg-amber-400',
      iconClass: warningCount30 > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-ink-muted',
      countClass: warningCount30 > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-ink-muted'
    },
    {
      id: 'critical10',
      title: '10m Final / Overdue',
      subtitle: 'Knock or conclude',
      value: criticalCount10,
      icon: AlertOctagon,
      accentBar: 'bg-rose-600 dark:bg-rose-400',
      iconClass: criticalCount10 > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-ink-muted',
      countClass: criticalCount10 > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-ink-muted'
    }
  ];

  return (
    <div className="space-y-3">
      {/* Occupancy Ratio Bar */}
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between text-xs">
          <span className="text-ink-secondary font-medium">
            {isViewingToday ? 'Occupancy Rate' : 'Booked Share'}
          </span>
          <span className="font-mono font-bold tabular-nums text-ink">{occupancyRate}%</span>
        </div>
        <div className="h-1.5 w-full bg-subtle rounded-sm overflow-hidden">
          <div
            className="h-full bg-ink dark:bg-launchpad-lime transition-all duration-300"
            style={{ width: `${occupancyRate}%` }}
          />
        </div>
      </div>

      {/* Unified Telemetry Ledger */}
      <div
        className={
          layout === 'sidebar'
            ? 'border border-line rounded-md divide-y divide-line overflow-hidden bg-surface'
            : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5'
        }
      >
        {metricRows.map((row) => {
          const IconComponent = row.icon;
          const isActive = activeFilter === row.id;

          return (
            <button
              key={row.id}
              type="button"
              onClick={() => setActiveFilter(isActive ? 'all' : row.id)}
              aria-pressed={isActive}
              className={`relative w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 ${
                layout !== 'sidebar' ? 'border border-line rounded-md' : ''
              } ${
                isActive
                  ? 'bg-subtle'
                  : 'bg-surface hover:bg-subtle/60'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-0 bottom-0 w-[3px] ${row.accentBar}`}
                />
              )}

              <div className="flex items-center gap-2.5 min-w-0">
                <IconComponent className={`w-4 h-4 shrink-0 ${row.iconClass}`} aria-hidden="true" />
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-ink block truncate">
                    {row.title}
                  </span>
                  <span className="text-xs text-ink-muted block truncate">
                    {row.subtitle}
                  </span>
                </div>
              </div>

              <span className={`text-lg font-mono font-bold tabular-nums shrink-0 ${row.countClass}`}>
                {row.value}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
