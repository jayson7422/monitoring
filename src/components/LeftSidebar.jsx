import React from 'react';
import {
  Grid3X3,
  Calendar,
  Settings2,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  LogOut,
  X
} from 'lucide-react';

export default function LeftSidebar({
  viewMode,
  setViewMode,
  soundEnabled,
  setSoundEnabled,
  theme,
  setTheme,
  onOpenCalendarSettings,
  currentUser,
  onLogout,
  linkedRoomsCount,
  isMobileOpen,
  onCloseMobile
}) {
  const isDark = theme === 'dark';

  const navItems = [
    { id: 'grid', label: 'Rooms Grid', icon: Grid3X3 },
    { id: 'timeline', label: 'Timeline', icon: Calendar }
  ];

  const handleNavClick = (id) => {
    setViewMode(id);
    if (onCloseMobile) onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        {/* Mobile close header */}
        <div className="flex items-center justify-between lg:hidden pb-2 border-b border-slate-200 dark:border-neutral-800">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Navigation
          </span>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Views Navigation */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-neutral-500">
            Monitor Views
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#d4eb52] text-slate-950 shadow-sm border border-[#b8ce35] dark:bg-[#d4eb52] dark:text-neutral-950 dark:border-transparent'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Settings & Controls */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-neutral-500">
            Controls
          </div>
          <div className="space-y-1">
            <button
              onClick={() => {
                onOpenCalendarSettings();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900/70 transition"
            >
              <span className="flex items-center gap-3">
                <Settings2 className="w-4 h-4 shrink-0" />
                <span>Calendar URLs</span>
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-neutral-900 text-slate-700 dark:text-neutral-300">
                {linkedRoomsCount}
              </span>
            </button>

            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900/70 transition"
            >
              <span className="flex items-center gap-3">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#718c06] dark:text-[#c5d63c] shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <span>Audio Alerts</span>
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                soundEnabled
                  ? 'bg-lime-100 text-lime-900 dark:bg-[#d4eb52]/20 dark:text-[#d4eb52]'
                  : 'bg-slate-100 text-slate-500 dark:bg-neutral-900 dark:text-neutral-400'
              }`}>
                {soundEnabled ? 'On' : 'Muted'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="Toggle Dark Mode"
              title={isDark ? 'Dark Mode' : 'Light Mode'}
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-neutral-300 dark:hover:text-white dark:hover:bg-neutral-900/70 transition cursor-pointer"
            >
              <span className="flex items-center gap-3">
                {isDark ? (
                  <Moon className="w-4 h-4 text-[#A3B174] shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span>Theme</span>
              </span>

              <span
                aria-hidden="true"
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                  isDark ? 'bg-[#A3B174]' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                    isDark ? 'translate-x-5' : 'translate-x-0'
                  }`}
                >
                  {isDark ? (
                    <Moon className="w-3 h-3 text-[#3F4736]" />
                  ) : (
                    <Sun className="w-3 h-3 text-amber-500" />
                  )}
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom User & Logout */}
      {currentUser && (
        <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-neutral-900 text-[#6e820f] dark:text-[#c5d63c] border border-slate-200 dark:border-neutral-800 font-bold flex items-center justify-center text-xs shrink-0">
              {currentUser.avatar || 'A'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {currentUser.name || currentUser.username}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-neutral-400 truncate">
                {currentUser.role || 'Staff'}
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 transition"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-56 shrink-0 bg-white dark:bg-neutral-950/90 border-r border-slate-200/80 dark:border-neutral-800">
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-neutral-950 h-full shadow-2xl border-r border-slate-200 dark:border-neutral-800 z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
