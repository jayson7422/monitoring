import React from 'react';
import { Menu } from 'lucide-react';
import LaunchpadLogo from './LaunchpadLogo';

export default function Header({
  currentTime,
  warningCount30,
  criticalCount10,
  onOpenMobileMenu
}) {
  return (
    <header className="bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-neutral-800 sticky top-0 z-40 px-4 lg:px-6 h-16 flex items-center transition-colors duration-200">
      <div className="w-full flex items-center justify-between gap-4">

        {/* Left: Mobile Menu + Brand Mark & Condensed Stacked Wordmark */}
        <div className="flex items-center gap-3">
          {onOpenMobileMenu && (
            <button
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-900 transition"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <div className="h-10 w-10 rounded-xl bg-[#c5d63c] border border-[#a9b928] flex items-center justify-center shadow-sm shrink-0">
            <LaunchpadLogo className="w-6 h-6" />
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex flex-col select-none leading-none"
              style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
            >
              <div className="w-[152px] flex justify-between text-[15px] font-bold text-slate-950 dark:text-[#c5d63c] uppercase">
                {'LAUNCHPAD'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
              <div className="w-[152px] flex justify-between text-[15px] font-bold text-slate-950 dark:text-[#c5d63c] uppercase mt-0.5">
                {'COWORKING'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-3 pl-3 border-l border-slate-200 dark:border-neutral-800">
              <span className="text-xs font-bold tracking-wide text-slate-600 dark:text-neutral-300 uppercase">
                Room Monitoring
              </span>
            </div>
          </div>
        </div>

        {/* Right: Clean Live Clock */}
        <div className="flex items-center text-xs font-mono font-semibold text-slate-700 dark:text-neutral-200">
          <span>
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
          </span>
        </div>

      </div>
    </header>
  );
}
