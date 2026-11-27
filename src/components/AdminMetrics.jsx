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
  inSessionCount = 0,
  pendingCount = 0,
  activeFilter,
  setActiveFilter
}) {
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;

  const metricCards = [
    {
      id: 'all',
      title: 'Total Spaces',
      value: totalRooms,
      subtitle: `${occupancyRate}% Overall Occupancy`,
      icon: DoorClosed,
      borderClass: activeFilter === 'all' 
        ? 'border-slate-900 ring-2 ring-slate-900/20 dark:border-lime-400 dark:ring-lime-400/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
      badgeBg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
    },
    {
      id: 'occupied',
      title: 'Currently Booked',
      value: occupiedCount,
      subtitle: pendingCount > 0 
        ? `${inSessionCount} in session • ${pendingCount} awaiting start` 
        : `${availableCount} Rooms Free for Walk-ins`,
      icon: Users2,
      borderClass: activeFilter === 'occupied' 
        ? 'border-blue-500 ring-2 ring-blue-500/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
      badgeBg: 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20'
    },
    {
      id: 'available',
      title: 'Available / Ready',
      value: availableCount,
      subtitle: 'Instant Reservation Ready',
      icon: CheckCircle2,
      borderClass: activeFilter === 'available' 
        ? 'border-[#8ea808] ring-2 ring-lime-400/40 dark:border-emerald-500 dark:ring-emerald-500/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
      badgeBg: 'bg-lime-50 text-lime-900 border border-lime-300 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 font-bold'
    },
    {
      id: 'warning30',
      title: '30-Min Warning',
      value: warningCount30,
      subtitle: 'Wrap-up Stage (Check Ext.)',
      icon: AlertTriangle,
      borderClass: activeFilter === 'warning30' 
        ? 'border-amber-500 ring-2 ring-amber-500/30' 
        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
      badgeBg: warningCount30 > 0 
        ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse font-bold dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40' 
        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
    },
    {
      id: 'critical10',
      title: '10-Min Critical',
      value: criticalCount10,
      subtitle: 'Knock / Conclude Required',
      icon: Flame,
      borderClass: activeFilter === 'critical10' 
        ? 'border-red-500 ring-2 ring-red-500/40' 
        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
      badgeBg: criticalCount10 > 0 
        ? 'bg-red-100 text-red-900 border border-red-300 animate-bounce font-bold dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/50' 
        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
      {metricCards.map((card) => {
        const IconComponent = card.icon;
        return (
          <button
            key={card.id}
            onClick={() => setActiveFilter(activeFilter === card.id ? 'all' : card.id)}
            className={`text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md dark:shadow-none ${card.borderClass}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{card.title}</span>
              <div className={`p-2 rounded-xl ${card.badgeBg}`}>
                <IconComponent className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">
                {card.value}
              </span>
              {card.id === 'all' && (
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">units</span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
              {card.subtitle}
            </p>
          </button>
        );
      })}
    </div>
  );
}
