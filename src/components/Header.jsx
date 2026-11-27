import React from 'react';
import { 
  Clock, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  RotateCcw, 
  PlusCircle, 
  FastForward,
  Sun,
  Moon,
  Sparkles,
  LogOut,
  UserCheck
} from 'lucide-react';
import LaunchpadLogo from './LaunchpadLogo';

export default function Header({ 
  currentTime, 
  isLiveTime, 
  setIsLiveTime, 
  adjustTimeMinutes, 
  resetToNow, 
  soundEnabled, 
  setSoundEnabled, 
  onOpenBookingModal,
  warningCount30,
  criticalCount10,
  theme,
  setTheme,
  currentUser,
  onLogout
}) {
  const isDark = theme === 'dark';

  return (
    <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 sticky top-0 z-40 px-4 lg:px-8 py-3 transition-colors duration-200 shadow-sm dark:shadow-none">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Brand & Subtitle with Launchpad Signage styling */}
        <div className="flex items-center gap-3.5">
          {/* Launchpad Logo Box with the signature lime background */}
          <div className="h-12 w-12 rounded-2xl bg-[#d4eb52] border-2 border-[#b8ce35] flex items-center justify-center shadow-md shadow-lime-500/20 shrink-0 transform hover:scale-105 transition-transform duration-200">
            <LaunchpadLogo className="w-8 h-8" isDark={false} />
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex flex-col">
                <span className="text-xs font-black tracking-[0.25em] text-slate-950 dark:text-white uppercase leading-tight font-sans">
                  LAUNCHPAD
                </span>
                <span className="text-[10px] font-extrabold tracking-[0.25em] text-[#718c06] dark:text-[#d4eb52] uppercase leading-tight font-sans">
                  COWORKING
                </span>
              </div>

              <span className="hidden sm:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Room Monitor
              </span>

              {/* Live indicator dot */}
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    criticalCount10 > 0 ? 'bg-red-400' : warningCount30 > 0 ? 'bg-amber-400' : 'bg-lime-500'
                  }`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${
                    criticalCount10 > 0 ? 'bg-red-500' : warningCount30 > 0 ? 'bg-amber-500' : 'bg-[#a3cc18]'
                  }`}></span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider">Live</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Launchpad Meeting Room Watchdog & Expiration Alerts
            </p>
          </div>
        </div>

        {/* Time Simulator, Theme Toggle & Action Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          
          {/* Simulated / Live Clock Panel */}
          <div className="flex items-center bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 rounded-xl p-1.5 shadow-inner">
            <div className="flex items-center gap-2 px-2.5 py-1 text-slate-700 dark:text-slate-200">
              <Clock className="w-4 h-4 text-[#8ea808] dark:text-lime-400 animate-pulse" />
              <div className="text-right">
                <div className="text-sm font-mono font-bold tracking-wider text-slate-900 dark:text-lime-300">
                  {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 -mt-0.5">
                  {currentTime.toLocaleDateString([], { month: 'short', day: 'numeric', weekday: 'short' })}
                </div>
              </div>
            </div>

            {/* Time Adjust Buttons */}
            <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-2 pr-1">
              <button
                onClick={() => setIsLiveTime(!isLiveTime)}
                title={isLiveTime ? "Pause Real-Time Clock" : "Resume Real-Time Clock"}
                className={`p-1.5 rounded-lg text-xs font-medium transition ${
                  isLiveTime 
                    ? 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-300 dark:border-transparent' 
                    : 'bg-lime-100 text-lime-900 border border-lime-300 dark:bg-lime-500/20 dark:text-lime-400 dark:border-lime-500/30 font-bold'
                }`}
              >
                {isLiveTime ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={() => adjustTimeMinutes(5)}
                title="Advance Clock +5 Minutes"
                className="px-2 py-1 rounded-lg text-[11px] font-mono bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-700/70 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-transparent transition flex items-center gap-0.5"
              >
                <span>+5m</span>
              </button>

              <button
                onClick={() => adjustTimeMinutes(15)}
                title="Advance Clock +15 Minutes (Triggers 30m/10m warnings)"
                className="px-2 py-1 rounded-lg text-[11px] font-mono bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30 transition flex items-center gap-0.5 font-bold"
              >
                <FastForward className="w-3 h-3" />
                <span>+15m</span>
              </button>

              <button
                onClick={resetToNow}
                title="Reset to Real Local Time"
                className="p-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Sound Alert Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2.5 rounded-xl border transition flex items-center gap-1.5 text-xs font-semibold ${
              soundEnabled
                ? 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 shadow-sm dark:bg-slate-800 dark:border-slate-700 dark:text-lime-400 dark:hover:bg-slate-700/80'
                : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600 dark:bg-slate-800/40 dark:border-slate-800 dark:text-slate-500 dark:hover:text-slate-400'
            }`}
            title={soundEnabled ? "Audio Warnings Enabled (30m & 10m alerts)" : "Audio Warnings Muted"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#8fae12] dark:text-lime-400" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Alerts On' : 'Muted'}</span>
          </button>

          {/* Theme Toggle: Light Mode / Dark Mode */}
          <button
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="p-2.5 rounded-xl border transition flex items-center gap-1.5 text-xs font-bold bg-white hover:bg-slate-100 border-slate-200 text-slate-800 shadow-sm dark:bg-slate-800 dark:border-slate-700 dark:text-amber-300 dark:hover:bg-slate-700"
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle Light and Dark Mode"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-700" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          {/* New Booking Button styled with Launchpad signature lime */}
          <button
            onClick={onOpenBookingModal}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs shadow-md shadow-lime-500/20 border border-[#b8ce35] transition transform active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-slate-950" />
            <span>Book Room</span>
          </button>

          {/* User Profile Pill & Log Out Button */}
          {currentUser && (
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-700 pl-2 sm:pl-2.5">
              <div className="hidden xl:flex flex-col text-right">
                <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                  {currentUser.name || currentUser.username}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-none">
                  {currentUser.role || 'Admin'}
                </span>
              </div>

              <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#718c06] dark:text-lime-400 border border-slate-200 dark:border-slate-700 font-extrabold flex items-center justify-center text-xs shadow-sm">
                {currentUser.avatar || 'A'}
              </div>

              <button
                onClick={onLogout}
                className="p-2 sm:px-2.5 sm:py-2 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/30 dark:hover:bg-red-900/40 dark:text-red-300 text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                title="Log out of Launchpad Portal"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Log Out</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
