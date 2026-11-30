import React from 'react';
import { 
  CheckCircle2, 
  DoorClosed, 
  AlertTriangle, 
  Flame, 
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
  layout = 'grid'
}) {
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;

  const metricCards = [
    {
      id: 'all',
      title: 'Total Spaces',
      value: totalRooms,
      subtitle: `${occupancyRate}% ${isViewingToday ? 'Live Occupancy' : 'Scheduled Rooms'}`,
      icon: DoorClosed,
      borderClass: activeFilter === 'all' 
        ? 'border-slate-900 ring-2 ring-slate-900/20 dark:border-lime-400 dark:ring-lime-400/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-neutral-800 dark:hover:border-neutral-700',
      badgeBg: 'text-slate-600 dark:text-neutral-300'
    },
    {
      id: 'occupied',
      title: isViewingToday ? 'Currently Occupied' : 'Rooms With Bookings',
      value: occupiedCount,
      subtitle: `${availableCount} ${isViewingToday ? 'Rooms Currently Vacant' : 'Rooms Unbooked'}`,
      icon: Users2,
      borderClass: activeFilter === 'occupied' 
        ? 'border-blue-500 ring-2 ring-blue-500/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-neutral-800 dark:hover:border-neutral-700',
      badgeBg: 'text-blue-600 dark:text-blue-400'
    },
    {
      id: 'available',
      title: isViewingToday ? 'Available / Vacant' : 'Unbooked All Day',
      value: availableCount,
      subtitle: 'Auto-Synced via Google Calendar',
      icon: CheckCircle2,
      borderClass: activeFilter === 'available' 
        ? 'border-[#8ea808] ring-2 ring-lime-400/40 dark:border-[#d4eb52] dark:ring-[#d4eb52]/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-neutral-800 dark:hover:border-neutral-700',
      badgeBg: 'text-[#718c06] dark:text-[#d4eb52]'
    },
    {
      id: 'warning30',
      title: '30-Min Warning',
      value: warningCount30,
      subtitle: 'Wrap-up Stage (Check Ext.)',
      icon: AlertTriangle,
      borderClass: activeFilter === 'warning30' 
        ? 'border-amber-500 ring-2 ring-amber-500/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-neutral-800 dark:hover:border-neutral-700',
      badgeBg: warningCount30 > 0 
        ? 'text-amber-600 animate-pulse dark:text-amber-400' 
        : 'text-slate-400 dark:text-neutral-500'
    },
    {
      id: 'critical10',
      title: '10-Min Critical',
      value: criticalCount10,
      subtitle: 'Knock / Conclude Required',
      icon: Flame,
      borderClass: activeFilter === 'critical10' 
        ? 'border-red-500 ring-2 ring-red-500/40' 
        : 'border-slate-200 hover:border-slate-300 dark:border-neutral-800 dark:hover:border-neutral-700',
      badgeBg: criticalCount10 > 0 
        ? 'text-red-600 animate-bounce dark:text-red-400' 
        : 'text-slate-400 dark:text-neutral-500'
    }
  ];

  return (
    <div className={
      layout === 'sidebar'
        ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5'
        : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5'
    }>
      {metricCards.map((card) => {
        const IconComponent = card.icon;
        if (layout === 'sidebar') {
          return (
            <button
              key={card.id}
              onClick={() => setActiveFilter(activeFilter === card.id ? 'all' : card.id)}
              className={`text-left p-3.5 rounded-2xl bg-white dark:bg-neutral-950 border transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md dark:shadow-none flex items-center justify-between gap-3 ${card.borderClass}`}
            >
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-neutral-400 block">
                  {card.title}
                </span>
                <p className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5 line-clamp-1">
                  {card.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xl font-bold text-slate-900 dark:text-white font-mono tracking-tight">
                  {card.value}
                </span>
                <div className={`p-1 ${card.badgeBg}`}>
                  <IconComponent className="w-4 h-4" />
                </div>
              </div>
            </button>
          );
        }

        return (
          <button
            key={card.id}
            onClick={() => setActiveFilter(activeFilter === card.id ? 'all' : card.id)}
            className={`text-left p-4 rounded-2xl bg-white dark:bg-neutral-950 border transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md dark:shadow-none ${card.borderClass}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-neutral-400">{card.title}</span>
              <div className={`p-1 ${card.badgeBg}`}>
                <IconComponent className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white font-mono tracking-tight">
                {card.value}
              </span>
              {card.id === 'all' && (
                <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">units</span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 line-clamp-1">
              {card.subtitle}
            </p>
          </button>
        );
      })}
    </div>
  );
}
