import React from 'react';
import { Menu, AlertTriangle, AlertOctagon } from 'lucide-react';
import LaunchpadLogo from './LaunchpadLogo';

export default function Header({
  currentTime,
  warningCount30 = 0,
  criticalCount10 = 0,
  onOpenMobileMenu
}) {
  const formattedTime = currentTime.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const formattedDate = currentTime.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  return (
    <header className="bg-surface border-b border-line sticky top-0 z-40 px-4 lg:px-6 min-h-14 py-2 flex items-center">
      <div className="w-full flex items-center justify-between gap-4">
        {/* Left: Mobile Menu + Brand Mark & Stacked Wordmark */}
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 rounded-md border border-line text-ink-secondary hover:text-ink hover:bg-subtle"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <div className="h-8 w-8 rounded-md bg-launchpad-lime flex items-center justify-center shrink-0">
            <LaunchpadLogo className="w-5 h-5" />
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div className="flex flex-col select-none leading-none font-display shrink-0">
              <div className="w-[132px] flex justify-between text-[0.875rem] font-bold text-ink dark:text-launchpad-lime uppercase">
                {'LAUNCHPAD'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
              <div className="w-[132px] flex justify-between text-[0.875rem] font-bold text-ink-secondary dark:text-ink uppercase mt-0.5">
                {'COWORKING'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-line">
              <span className="text-xs font-semibold text-ink-secondary">
                Room Monitoring
              </span>
            </div>
          </div>
        </div>

        {/* Right: Active Alert Summary + Live Tabular Clock */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {(criticalCount10 > 0 || warningCount30 > 0) && (
            <div className="hidden md:flex items-center gap-2 text-xs font-mono">
              {criticalCount10 > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 font-semibold tabular-nums">
                  <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{criticalCount10} critical</span>
                </span>
              )}
              {warningCount30 > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 font-semibold tabular-nums">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{warningCount30} wrap-up</span>
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
            <span className="hidden sm:inline text-ink-muted">{formattedDate}</span>
            <span className="hidden sm:inline text-line-strong" aria-hidden="true">/</span>
            <time
              dateTime={currentTime.toISOString()}
              className="font-semibold text-ink tracking-tight"
            >
              {formattedTime}
            </time>
          </div>
        </div>
      </div>
    </header>
  );
}
