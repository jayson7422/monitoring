import React, { useEffect, useRef } from 'react';
import {
  LayoutGrid,
  CalendarRange,
  History,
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
  isAdmin = false,
  onLogout,
  linkedRoomsCount,
  historyRoomsCount = 0,
  isMobileOpen,
  onCloseMobile
}) {
  const isDark = theme === 'dark';
  const drawerRef = useRef(null);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;

    if (isMobileOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isMobileOpen && dialog.open) {
      dialog.close();
    }
  }, [isMobileOpen]);

  // Safari fallback for closedby="any" light dismiss
  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e) => { pressedOutside = isOutside(e); };
    const onUp = (e) => { if (pressedOutside && isOutside(e)) dialog.close(); };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const navItems = [
    { id: 'grid', label: 'Rooms Grid', icon: LayoutGrid },
    { id: 'timeline', label: 'Timeline', icon: CalendarRange },
    { id: 'history', label: 'Room History', icon: History, badge: historyRoomsCount }
  ];

  const handleNavClick = (id) => {
    setViewMode(id);
    if (onCloseMobile) onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-3.5">
      <div className="space-y-6">
        {/* Mobile Drawer Header */}
        <div className="flex items-center justify-between lg:hidden pb-3 border-b border-line">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-ink-muted">
            Navigation
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-subtle"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Monitor Views */}
        <div>
          <div className="px-2.5 mb-2 text-xs font-mono uppercase tracking-wider text-ink-muted">
            Views
          </div>
          <nav aria-label="Monitor views" className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-xs font-semibold ${
                    isActive
                      ? 'bg-subtle text-ink'
                      : 'text-ink-secondary hover:text-ink hover:bg-subtle/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-launchpad-olive dark:text-launchpad-lime' : 'text-ink-muted'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="font-mono text-xs tabular-nums px-1.5 py-0.5 rounded bg-surface text-ink-secondary border border-line shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Controls */}
        <div className="pt-4 border-t border-line">
          <div className="px-2.5 mb-2 text-xs font-mono uppercase tracking-wider text-ink-muted">
            Controls
          </div>
          <div className="space-y-0.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onOpenCalendarSettings();
                  if (onCloseMobile) onCloseMobile();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-ink-secondary hover:text-ink hover:bg-subtle/60"
              >
                <span className="flex items-center gap-2.5">
                  <Settings2 className="w-4 h-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span>Calendar Feeds</span>
                </span>
                <span className="font-mono text-xs tabular-nums px-1.5 py-0.5 rounded bg-subtle text-ink border border-line">
                  {linkedRoomsCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              aria-pressed={soundEnabled}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-ink-secondary hover:text-ink hover:bg-subtle/60"
            >
              <span className="flex items-center gap-2.5">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-launchpad-olive dark:text-launchpad-lime shrink-0" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                )}
                <span>Audio Alerts</span>
              </span>
              <span className={`font-mono text-xs ${
                soundEnabled ? 'text-launchpad-olive dark:text-launchpad-lime font-semibold' : 'text-ink-muted'
              }`}>
                {soundEnabled ? 'On' : 'Muted'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="Dark mode"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-semibold text-ink-secondary hover:text-ink hover:bg-subtle/60"
            >
              <span className="flex items-center gap-2.5">
                {isDark ? (
                  <Moon className="w-4 h-4 text-launchpad-lime shrink-0" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                )}
                <span>Dark Mode</span>
              </span>

              <span
                aria-hidden="true"
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors border ${
                  isDark
                    ? 'bg-launchpad-lime border-[#aebf22]'
                    : 'bg-subtle border-line-strong'
                }`}
              >
                <span
                  className={`block h-3.5 w-3.5 rounded-full transition-transform ${
                    isDark
                      ? 'translate-x-4 bg-launchpad-lime-ink'
                      : 'translate-x-0 bg-ink-secondary'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Account Profile & Sign Out */}
      {currentUser && (
        <div className="pt-3.5 border-t border-line space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="h-8 w-8 rounded-md bg-subtle border border-line text-ink font-mono font-bold flex items-center justify-center text-xs shrink-0">
              {currentUser.avatar || 'A'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold tracking-wide text-ink truncate">
                {currentUser.name || 'Admin'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Rail */}
      <aside className="hidden lg:block w-56 shrink-0 bg-surface border-r border-line">
        <div className="sticky top-14 h-[calc(100dvh-3.5rem)] overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Native Dialog Drawer */}
      <dialog
        ref={drawerRef}
        closedby="any"
        aria-label="Navigation menu"
        onClose={() => {
          if (isMobileOpen && onCloseMobile) onCloseMobile();
        }}
        className="app-drawer lg:hidden"
      >
        {sidebarContent}
      </dialog>
    </>
  );
}
