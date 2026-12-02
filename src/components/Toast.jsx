import React from 'react';
import { AlertTriangle, AlertOctagon, CheckCircle2, Info, X } from 'lucide-react';

export default function Toast({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const isCritical = toast.type === 'critical';
        const isWarning = toast.type === 'warning';
        const isSuccess = toast.type === 'success';

        let accentClass = 'border-l-sky-600 dark:border-l-sky-400';
        let Icon = Info;
        let iconColor = 'text-sky-600 dark:text-sky-400';

        if (isCritical) {
          accentClass = 'border-l-rose-600 dark:border-l-rose-400';
          Icon = AlertOctagon;
          iconColor = 'text-rose-600 dark:text-rose-400';
        } else if (isWarning) {
          accentClass = 'border-l-amber-600 dark:border-l-amber-400';
          Icon = AlertTriangle;
          iconColor = 'text-amber-600 dark:text-amber-400';
        } else if (isSuccess) {
          accentClass = 'border-l-launchpad-olive dark:border-l-launchpad-lime';
          Icon = CheckCircle2;
          iconColor = 'text-launchpad-olive dark:text-launchpad-lime';
        }

        return (
          <div
            key={toast.id}
            role={isCritical ? 'alert' : 'status'}
            className={`pointer-events-auto p-3.5 rounded-md bg-surface text-ink border border-line border-l-[3px] ${accentClass} shadow-lg flex items-start gap-3`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold leading-snug text-ink">{toast.title}</div>
              <div className="text-xs text-ink-secondary mt-0.5 leading-snug">{toast.message}</div>

              {(toast.onSnooze || toast.onDone) && (
                <div className="flex items-center gap-2 mt-2.5">
                  {toast.onSnooze && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.onSnooze();
                        onDismiss(toast.id);
                      }}
                      className="px-2.5 py-1 rounded text-xs font-semibold bg-subtle hover:bg-line/70 text-ink border border-line-strong"
                    >
                      Snooze 5m
                    </button>
                  )}
                  {toast.onDone && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.onDone();
                        onDismiss(toast.id);
                      }}
                      className="px-2.5 py-1 rounded text-xs font-bold bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink border border-[#aebf22]"
                    >
                      Done
                    </button>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss ${toast.title}`}
              className="p-1 rounded text-ink-muted hover:text-ink hover:bg-subtle shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
