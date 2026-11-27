import React from 'react';
import { AlertTriangle, Flame, CheckCircle, Info, X } from 'lucide-react';

export default function Toast({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const isCritical = toast.type === 'critical';
        const isWarning = toast.type === 'warning';
        const isSuccess = toast.type === 'success';

        let bg = 'bg-white border-slate-200 text-slate-800 shadow-xl dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100';
        let Icon = Info;
        let iconColor = 'text-blue-600 dark:text-blue-400';

        if (isCritical) {
          bg = 'bg-red-50 border-red-300 text-red-950 shadow-xl shadow-red-500/10 dark:bg-red-950 dark:border-red-500/80 dark:text-red-100';
          Icon = Flame;
          iconColor = 'text-red-600 dark:text-red-400 animate-bounce';
        } else if (isWarning) {
          bg = 'bg-amber-50 border-amber-300 text-amber-950 shadow-xl shadow-amber-500/10 dark:bg-amber-950 dark:border-amber-500/80 dark:text-amber-100';
          Icon = AlertTriangle;
          iconColor = 'text-amber-600 dark:text-amber-400';
        } else if (isSuccess) {
          bg = 'bg-lime-50 border-lime-300 text-lime-950 shadow-xl shadow-lime-500/10 dark:bg-emerald-950 dark:border-emerald-500/80 dark:text-emerald-100';
          Icon = CheckCircle;
          iconColor = 'text-[#718c06] dark:text-emerald-400';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-2xl border flex items-start gap-3 backdrop-blur-md transition-all duration-300 transform translate-y-0 ${bg}`}
          >
            <div className="shrink-0 mt-0.5">
              <Icon className={`w-5 h-5 ${iconColor}`} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-bold leading-tight">{toast.title}</div>
              <div className="text-[11px] opacity-90 mt-0.5 leading-snug">{toast.message}</div>
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-slate-800 dark:hover:text-white transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
