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

        let bg = 'bg-white border-slate-200 text-slate-800 shadow-xl dark:bg-neutral-950 dark:border-neutral-800 dark:text-white';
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
          bg = 'bg-lime-50 border-lime-300 text-lime-950 shadow-xl shadow-lime-500/10 dark:bg-emerald-950 dark:border-[#d4eb52]/80 dark:text-emerald-100';
          Icon = CheckCircle;
          iconColor = 'text-[#718c06] dark:text-[#d4eb52]';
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
              {(toast.onSnooze || toast.onDone) && (
                <div className="flex items-center gap-2 mt-2.5">
                  {toast.onSnooze && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.onSnooze();
                        onDismiss(toast.id);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/90 hover:bg-white text-slate-800 border border-slate-300 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:text-neutral-100 dark:border-neutral-700 transition"
                    >
                      Snooze
                    </button>
                  )}
                  {toast.onDone && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.onDone();
                        onDismiss(toast.id);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 border border-[#b8ce35] transition"
                    >
                      Done
                    </button>
                  )}
                </div>
              )}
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
