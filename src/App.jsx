import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search,
  Settings2
} from 'lucide-react';
import Header from './components/Header';
import LeftSidebar from './components/LeftSidebar';
import RightSidebar from './components/RightSidebar';
import WarningBanner from './components/WarningBanner';
import RoomCard from './components/RoomCard';
import TimelineView from './components/TimelineView';
import HistoryView from './components/HistoryView';
import RoomDetailsModal from './components/RoomDetailsModal';
import CalendarSettingsModal from './components/CalendarSettingsModal';
import Toast from './components/Toast';
import LoginView from './components/LoginView';
import LaunchpadLogo from './components/LaunchpadLogo';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import {
  fetchRoomsFromDb,
  createRoomInDb,
  updateRoomInDb,
  deleteRoomFromDb,
  fetchAppSettingsFromDb,
  saveAppSettingsToDb,
  saveRoomCalendarSettingsToDb,
  fetchRoomHistoryFromDb,
  recordCompletedRentalsToDb,
  mapDbRoomToUi,
  mapDbHistoryRowToUi
} from './services/roomService';
import { getRoomTimeDetails } from './utils/timeUtils';
import {
  fetchRoomCalendarEvents,
  fetchAllRoomCalendarConfigs,
  saveRoomCalendarConfig,
  deleteRoomCalendarConfig,
  saveServerSyncInterval,
  syncRoomStateWithTime,
  mirrorLp3ParentChildHistory,
  markMeetingStartedInStorage,
  toLocalDateString,
  parseLocalDateString
} from './utils/calendarUtils';
import { soundAlerts } from './utils/sound';

const PREFERRED_FLOOR_ORDER = [
  'Launchpad Coworking (LP1)',
  'Launchpad Suite (LP3)',
  'LPOG (One Griffinstone)',
  'Team Launchpad'
];

const ROOM_CODE_ORDER = [
  'LP1-RR',
  'LP1-ES',
  'LP3-A1',
  'LP3-A2',
  'LP3-COMB',
  'LPOG-MR1',
  'LPOG-MR2',
  'LPOG-COMB'
];

function formatSupabaseUser(user) {
  if (!user) return null;
  const email = (user.email || '').toLowerCase();
  const isStaff = email === 'staffmonitoring@launchpadcoworkingph.com' || user.user_metadata?.role === 'Staff';
  const label = isStaff ? 'Staff' : 'Admin';
  return {
    id: user.id,
    email: user.email || '',
    name: label,
    role: label,
    avatar: label.charAt(0).toUpperCase()
  };
}

export default function App() {
  // Theme Mode: follows system preference by default; manual toggle stores override only when diverging from system
  const getSystemTheme = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';

  const [themeOverride, setThemeOverride] = useState(() => {
    try {
      const saved = localStorage.getItem('launchpad-theme');
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch {
      return null;
    }
  });
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);
  const theme = themeOverride || systemTheme;

  const setTheme = useCallback((nextScheme) => {
    const osScheme = getSystemTheme();
    if (nextScheme === osScheme) {
      setThemeOverride(null);
      try {
        localStorage.removeItem('launchpad-theme');
      } catch {}
    } else {
      setThemeOverride(nextScheme);
      try {
        localStorage.setItem('launchpad-theme', nextScheme);
      } catch {}
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onSystemChange = (e) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onSystemChange);

    const onStorage = (e) => {
      if (e.key === 'launchpad-theme') {
        setThemeOverride(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', themeOverride || 'light dark');
    }
  }, [theme, themeOverride]);

  // Authenticated user session state (managed by Supabase Auth)
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isDbLoading, setIsDbLoading] = useState(false);

  // Toast notifications & 10-minute alert Snooze/Done state
  const [toasts, setToasts] = useState([]);
  const [snoozedAlerts, setSnoozedAlerts] = useState({});
  const [dismissedAlerts, setDismissedAlerts] = useState({});

  const addToast = useCallback((title, message, type = 'info', actions = null) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev.slice(-3), { id, title, message, type, ...(actions || {}) }]);
    const duration = actions ? 15000 : 5000;
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const handleSnoozeAlert = useCallback((room, minutes = 5) => {
    const key = `${room.id}__${room.currentBooking?.id || room.currentBooking?.startTime || ''}`;
    setSnoozedAlerts(prev => ({ ...prev, [key]: Date.now() + minutes * 60 * 1000 }));
    roomWarningStates.current.set(room.id, 'snoozed');
    addToast('Alert Snoozed', `Will remind again in ${minutes} minutes for ${room.name}.`, 'info');
  }, [addToast]);

  const handleDoneAlert = useCallback((room) => {
    const key = `${room.id}__${room.currentBooking?.id || room.currentBooking?.startTime || ''}`;
    setDismissedAlerts(prev => ({ ...prev, [key]: true }));
    roomWarningStates.current.set(room.id, 'done');
  }, []);

  const hydratedUserIdRef = useRef(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const setStableCurrentUser = useCallback((rawUser) => {
    setCurrentUser(prev => {
      const next = formatSupabaseUser(rawUser);
      if (!prev && !next) return null;
      if (
        prev &&
        next &&
        prev.id === next.id &&
        prev.email === next.email &&
        prev.name === next.name &&
        prev.role === next.role
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  // Listen to Supabase Auth session without re-triggering reloads on tab focus / token refresh
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setStableCurrentUser(data?.session?.user);
      setIsAuthLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        hydratedUserIdRef.current = null;
        setIsHydrated(false);
        setCurrentUser(null);
        return;
      }
      if (event === 'TOKEN_REFRESHED') {
        // Keep existing user identity stable when returning from Alt-Tab or switching browser tabs
        return;
      }
      setStableCurrentUser(session?.user);
    });

    return () => {
      subscription?.subscription?.unsubscribe();
    };
  }, [setStableCurrentUser]);

  const handleLogin = (supabaseUser) => {
    const formatted = formatSupabaseUser(supabaseUser);
    setStableCurrentUser(supabaseUser);
    soundAlerts.playSuccess();
    addToast('Access Granted', `Welcome back, ${formatted.name}!`, 'success');
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    hydratedUserIdRef.current = null;
    setIsHydrated(false);
    setCurrentUser(null);
    setRooms([]);
    addToast('Logged Out', 'You have been safely signed out of the monitor portal.', 'info');
  };

  // Real-time live clock & selected monitor date
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString(new Date()));
  const [soundEnabled, setSoundEnabled] = useState(true);

  const todayDateStr = toLocalDateString(currentTime);
  const isViewingToday = selectedDate === todayDateStr;

  // Google Calendar integration state (stored in Supabase `app_settings` & `rooms`)
  const [calendarConfig, setCalendarConfig] = useState({
    autoSyncEnabled: true,
    syncIntervalSeconds: 15
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [roomSyncStatuses, setRoomSyncStatuses] = useState({});

  // Core Room State (loaded exclusively from Supabase `rooms` table)
  const [rooms, setRooms] = useState([]);
  const [roomCalendarConfigs, setRoomCalendarConfigs] = useState({});

  // Live refs so background real-time polling never hits stale closures or restarts unnecessarily
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;
  const roomCalendarConfigsRef = useRef(roomCalendarConfigs);
  roomCalendarConfigsRef.current = roomCalendarConfigs;
  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;
  const isSyncInFlightRef = useRef(false);

  // Track past warning states and already-persisted rental history IDs
  const roomWarningStates = useRef(new Map());
  const recordedHistoryIdsRef = useRef(new Set());

  const currentUserId = currentUser?.id || null;
  const isAdmin = currentUser?.role === 'Admin';

  // Sync all linked rooms independently using each room's own calendar credentials
  const syncAllRoomsWithGoogleCalendar = useCallback(async (
    roomsOverride = null,
    dateOverride = null,
    showToast = false,
    serverConfigsOverride = null
  ) => {
    if (isSyncInFlightRef.current && !showToast && !roomsOverride && !dateOverride) {
      return;
    }

    const targetRooms = roomsOverride || roomsRef.current;
    const targetDate = dateOverride || selectedDateRef.current;
    const viewingToday = targetDate === toLocalDateString(new Date());

    if (!targetRooms || targetRooms.length === 0) {
      return;
    }

    isSyncInFlightRef.current = true;
    if (showToast) {
      setIsSyncing(true);
    }

    try {
      let latestServerConfigs = serverConfigsOverride || roomCalendarConfigsRef.current;
      if (!serverConfigsOverride) {
        try {
          const serverData = await fetchAllRoomCalendarConfigs();
          latestServerConfigs = serverData.rooms || {};
          setRoomCalendarConfigs(prev => {
            if (JSON.stringify(prev) === JSON.stringify(latestServerConfigs)) return prev;
            return latestServerConfigs;
          });
        } catch (_) {
          // Fallback to in-memory configs if server endpoint is momentarily unavailable
        }
      }

      const hasAnyConfigured = targetRooms.some((r) => Boolean(latestServerConfigs[r.id]?.hasSecretIcsUrl));

      if (!hasAnyConfigured) {
        if (showToast) {
          if (isAdmin) {
            setIsCalendarSettingsOpen(true);
            addToast('No Calendars Configured', 'Configure at least one room’s Secret iCal URL in Calendar Settings.', 'info');
          } else {
            addToast('No Calendars Configured', 'Ask an Admin to link room calendar feeds.', 'info');
          }
        }
        return;
      }

      const statusUpdates = {};
      const resultsByRoomId = new Map();
      const failedRoomIds = new Set();

      await Promise.all(
        targetRooms.map(async (room) => {
          const roomCfg = latestServerConfigs[room.id] || {};
          const isRoomSyncEnabled = roomCfg.syncEnabled !== undefined
            ? Boolean(roomCfg.syncEnabled)
            : (room.calendarSyncEnabled !== false);

          if (!isRoomSyncEnabled) {
            statusUpdates[room.id] = { state: 'disabled', error: 'Synchronization disabled for this room' };
            return;
          }

          const hasServerSecret = Boolean(roomCfg.hasSecretIcsUrl);

          if (!hasServerSecret) {
            statusUpdates[room.id] = { state: 'unlinked', error: 'No Secret iCal URL configured' };
            return;
          }

          try {
            const events = await fetchRoomCalendarEvents({
              roomId: room.id,
              targetDate,
              roomCode: room.code,
              roomName: room.name,
              hasServerSecret
            });
            resultsByRoomId.set(room.id, events);
            statusUpdates[room.id] = { state: 'synced', count: events.length };
          } catch (err) {
            failedRoomIds.add(room.id);
            statusUpdates[room.id] = { state: 'error', error: err.message || 'Failed to sync' };
          }
        })
      );

      // Ignore stale response if user switched to another date while request was in flight
      if (targetDate !== selectedDateRef.current) {
        return;
      }

      const now = new Date();
      setRooms(prevRooms =>
        mirrorLp3ParentChildHistory(
          prevRooms.map(room => {
            if (failedRoomIds.has(room.id) && !dateOverride) {
              // Keep existing events during silent background poll if a transient network error occurred
              return syncRoomStateWithTime(room, now, viewingToday);
            }
            if (!resultsByRoomId.has(room.id)) {
              return syncRoomStateWithTime(
                { ...room, calendarEvents: [], currentBooking: null, upcomingBookings: [] },
                now,
                viewingToday
              );
            }
            const events = resultsByRoomId.get(room.id);
            return syncRoomStateWithTime(
              {
                ...room,
                calendarEvents: events,
                currentBooking: null,
                upcomingBookings: events
              },
              now,
              viewingToday
            );
          })
        )
      );

      setRoomSyncStatuses(statusUpdates);
      setLastSyncTime(new Date().toISOString());

      if (showToast) {
        const syncedCount = Object.values(statusUpdates).filter(s => s.state === 'synced').length;
        const errorCount = Object.values(statusUpdates).filter(s => s.state === 'error').length;
        if (errorCount === 0) {
          soundAlerts.playSuccess();
          addToast('Google Calendar Synced', `Fetched schedules for ${syncedCount} linked room(s) on ${targetDate}.`, 'success');
        } else {
          const firstErr = Object.values(statusUpdates).find(s => s.state === 'error')?.error;
          addToast(
            'Calendar Sync Error',
            `${syncedCount} synced, ${errorCount} failed${firstErr ? `: ${firstErr}` : '. Check Calendar URLs.'}`,
            'warning'
          );
        }
      }
    } finally {
      isSyncInFlightRef.current = false;
      if (showToast) {
        setIsSyncing(false);
      }
    }
  }, [addToast]);

  // Load rooms, settings & rental history from Supabase once per authenticated user session
  useEffect(() => {
    if (!currentUserId || !isSupabaseConfigured) return;
    if (hydratedUserIdRef.current === currentUserId) return;

    let cancelled = false;
    setIsDbLoading(true);

    Promise.all([
      fetchRoomsFromDb(),
      fetchAppSettingsFromDb(),
      fetchRoomHistoryFromDb(),
      fetchAllRoomCalendarConfigs().catch(() => ({ rooms: {} }))
    ])
      .then(([dbRooms, dbSettings, dbHistory, serverConfigs]) => {
        if (cancelled) return;
        hydratedUserIdRef.current = currentUserId;
        const hydrated = dbRooms.map(room => {
          const hist = dbHistory[room.id] || [];
          hist.forEach(h => recordedHistoryIdsRef.current.add(h.id));
          return { ...room, sessionHistory: hist };
        });
        const mirroredRooms = mirrorLp3ParentChildHistory(hydrated);
        const initialServerConfigs = serverConfigs.rooms || {};
        roomsRef.current = mirroredRooms;
        roomCalendarConfigsRef.current = initialServerConfigs;
        setRooms(mirroredRooms);
        setCalendarConfig(dbSettings);
        setRoomCalendarConfigs(initialServerConfigs);
        setIsHydrated(true);
        syncAllRoomsWithGoogleCalendar(mirroredRooms, selectedDateRef.current, false, initialServerConfigs);
      })
      .catch((err) => {
        if (cancelled) return;
        addToast('Database Error', err.message || 'Failed to load rooms from Supabase.', 'critical');
      })
      .finally(() => {
        if (!cancelled) setIsDbLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUserId, addToast, syncAllRoomsWithGoogleCalendar]);

  // Real-time Supabase subscriptions (`rooms`, `app_settings`, `room_history`) for instant in-place updates
  useEffect(() => {
    if (!currentUserId || !isSupabaseConfigured || !supabase) return;

    const channel = supabase
      .channel('launchpad-room-monitor-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms' },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            const mapped = mapDbRoomToUi(payload.new);
            setRooms(prev => {
              if (prev.some(r => r.id === mapped.id)) return prev;
              return mirrorLp3ParentChildHistory([...prev, mapped]);
            });
            fetchAllRoomCalendarConfigs()
              .then(data => {
                if (data?.rooms) setRoomCalendarConfigs(data.rooms);
              })
              .catch(() => {});
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            const mapped = mapDbRoomToUi(payload.new);
            setRooms(prev =>
              mirrorLp3ParentChildHistory(
                prev.map(r =>
                  r.id === mapped.id
                    ? {
                        ...r,
                        name: mapped.name,
                        shortName: mapped.shortName,
                        code: mapped.code,
                        floor: mapped.floor,
                        zone: mapped.zone,
                        capacity: mapped.capacity,
                        type: mapped.type,
                        color: mapped.color,
                        googleCalendarUrl: mapped.googleCalendarUrl,
                        calendarSyncEnabled: mapped.calendarSyncEnabled,
                        amenities: mapped.amenities,
                        sortOrder: mapped.sortOrder
                      }
                    : r
                )
              )
            );
          } else if (payload.eventType === 'DELETE' && payload.old?.id) {
            const deletedId = payload.old.id;
            setRooms(prev => prev.filter(r => r.id !== deletedId));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_settings' },
        (payload) => {
          if ((payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') && payload.new) {
            setCalendarConfig({
              autoSyncEnabled: Boolean(payload.new.auto_sync_enabled),
              syncIntervalSeconds: Number(payload.new.sync_interval_seconds) || 15
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_history' },
        (payload) => {
          if ((payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') && payload.new) {
            const entry = mapDbHistoryRowToUi(payload.new);
            recordedHistoryIdsRef.current.add(entry.id);
            setRooms(prev =>
              mirrorLp3ParentChildHistory(
                prev.map(r => {
                  if (r.id !== entry.roomId) return r;
                  const existing = (r.sessionHistory || []).filter(h => h.id !== entry.id);
                  const merged = [entry, ...existing].sort(
                    (a, b) => new Date(b.actualEnd).getTime() - new Date(a.actualEnd).getTime()
                  );
                  return { ...r, sessionHistory: merged };
                })
              )
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  // Active filters and views
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'occupied', 'available', 'warning30', 'critical10'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFloor, setSelectedFloor] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid', 'timeline'
  const [sortBy, setSortBy] = useState('default'); // 'default', 'urgency', 'name', 'capacity'

  // Modals & mobile drawer state
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedDetailsRoomId, setSelectedDetailsRoomId] = useState(null);
  const [isCalendarSettingsOpen, setIsCalendarSettingsOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const selectedDetailsRoom = useMemo(
    () => rooms.find(r => r.id === selectedDetailsRoomId) || null,
    [rooms, selectedDetailsRoomId]
  );

  // Live Clock tick (every 1 second)
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Automatically evaluate room active/upcoming bookings as currentTime or selectedDate changes
  useEffect(() => {
    setRooms(prevRooms =>
      mirrorLp3ParentChildHistory(
        prevRooms.map(room => syncRoomStateWithTime(room, currentTime, isViewingToday))
      )
    );
  }, [currentTime, isViewingToday]);

  // Automatically persist newly completed rentals to Supabase `room_history`
  useEffect(() => {
    if (!currentUserId || !isSupabaseConfigured) return;
    const newEntries = [];

    rooms.forEach(room => {
      (room.sessionHistory || []).forEach(entry => {
        if (entry?.id && !recordedHistoryIdsRef.current.has(entry.id)) {
          recordedHistoryIdsRef.current.add(entry.id);
          newEntries.push({ ...entry, roomId: entry.roomId || room.id });
        }
      });
    });

    if (newEntries.length > 0) {
      recordCompletedRentalsToDb(newEntries).catch(() => {
        // Allow retry on next sync if transient network error occurred
        newEntries.forEach(e => recordedHistoryIdsRef.current.delete(e.id));
      });
    }
  }, [rooms, currentUserId]);

  // Monitor rooms for warning state transitions (30m warning and 10m critical alert) when viewing Today
  useEffect(() => {
    if (!isViewingToday) return;

    rooms.forEach(room => {
      if (!room.currentBooking || !room.currentBooking.isStarted) {
        roomWarningStates.current.delete(room.id);
        return;
      }

      const details = getRoomTimeDetails(room, currentTime);
      const prevStatus = roomWarningStates.current.get(room.id);
      const alertKey = `${room.id}__${room.currentBooking?.id || room.currentBooking?.startTime || ''}`;
      const snoozeUntil = snoozedAlerts[alertKey];
      const isSnoozed = Boolean(snoozeUntil && Date.now() < snoozeUntil);
      const isDismissed = Boolean(dismissedAlerts[alertKey]);

      if (isDismissed || isSnoozed) {
        return;
      }

      if (details.isCritical10 && prevStatus !== 'critical-10') {
        roomWarningStates.current.set(room.id, 'critical-10');
        soundAlerts.playCritical10m();
        addToast(
          `10-Min Critical Alert: ${room.name}`,
          `${room.currentBooking.company}'s session has only ${details.remainingMinutes} minutes left!`,
          'critical',
          {
            onSnooze: () => handleSnoozeAlert(room, 5),
            onDone: () => handleDoneAlert(room)
          }
        );
      } else if (details.isWarning30 && prevStatus !== 'warning-30' && prevStatus !== 'critical-10') {
        roomWarningStates.current.set(room.id, 'warning-30');
        soundAlerts.playWarning30m();
        addToast(
          `30-Min Wrap-up Warning: ${room.name}`,
          `${room.currentBooking.company}'s session ends in ~30 minutes (${details.endTimeFormatted}).`,
          'warning'
        );
      } else if (!details.isCritical10 && !details.isWarning30) {
        roomWarningStates.current.set(room.id, 'normal');
      }
    });
  }, [currentTime, rooms, isViewingToday, addToast, snoozedAlerts, dismissedAlerts, handleSnoozeAlert, handleDoneAlert]);

  // Keep sound service in sync with state
  useEffect(() => {
    soundAlerts.enabled = soundEnabled;
  }, [soundEnabled]);

  // Fetch immediately when selectedDate changes
  const prevSelectedDateRef = useRef(selectedDate);
  useEffect(() => {
    if (!isHydrated || !currentUserId) return;
    if (prevSelectedDateRef.current !== selectedDate) {
      prevSelectedDateRef.current = selectedDate;
      syncAllRoomsWithGoogleCalendar(null, selectedDate, false);
    }
  }, [isHydrated, currentUserId, selectedDate, syncAllRoomsWithGoogleCalendar]);

  // Continuous silent background calendar polling for real-time schedule updates (no reload on tab switch)
  useEffect(() => {
    if (!isHydrated || !currentUserId || !calendarConfig.autoSyncEnabled) return;

    const configuredSec = Number(calendarConfig.syncIntervalSeconds) || 15;
    const effectiveSec = configuredSec === 60 ? 15 : Math.max(10, configuredSec);
    const intervalMs = effectiveSec * 1000;

    const timer = setInterval(() => {
      syncAllRoomsWithGoogleCalendar(null, null, false);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [
    isHydrated,
    currentUserId,
    calendarConfig.autoSyncEnabled,
    calendarConfig.syncIntervalSeconds,
    syncAllRoomsWithGoogleCalendar
  ]);

  const handleAddRoom = async (roomInput) => {
    if (!isAdmin) return;
    try {
      const created = await createRoomInDb(roomInput);
      const nextRooms = [...rooms, created];
      setRooms(nextRooms);
      soundAlerts.playSuccess();
      addToast('Room Added', `${created.name} saved to Supabase.`, 'success');
      if (created.googleCalendarUrl) {
        syncAllRoomsWithGoogleCalendar(nextRooms, selectedDate, true);
      }
    } catch (err) {
      addToast('Add Room Failed', err.message || 'Could not create room in Supabase.', 'critical');
      throw err;
    }
  };

  const handleUpdateRoom = async (roomId, updates) => {
    if (!isAdmin) return;
    try {
      const updated = await updateRoomInDb(roomId, updates);
      const nextRooms = rooms.map(r => (r.id === roomId ? { ...r, ...updated } : r));
      setRooms(nextRooms);
      soundAlerts.playSuccess();
      addToast('Room Updated', `${updated.name} saved to Supabase.`, 'success');
      if (updated.googleCalendarUrl) {
        syncAllRoomsWithGoogleCalendar(nextRooms, selectedDate, true);
      }
    } catch (err) {
      addToast('Update Failed', err.message || 'Could not update room in Supabase.', 'critical');
      throw err;
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!isAdmin) return;
    try {
      await deleteRoomFromDb(roomId);
      await deleteRoomCalendarConfig(roomId);
      setRoomCalendarConfigs(prev => {
        const next = { ...prev };
        delete next[roomId];
        return next;
      });
      setRooms(prev => prev.filter(r => r.id !== roomId));
      addToast('Room Removed', 'Room deleted from Supabase.', 'info');
    } catch (err) {
      addToast('Delete Failed', err.message || 'Could not delete room.', 'critical');
    }
  };

  // Save per-room Google Calendar settings (Secret iCal URL on backend, syncEnabled in DB + backend)
  const handleSaveRoomCalendarSettings = async (roomId, payload) => {
    if (!isAdmin) return;
    const savedServerRoom = await saveRoomCalendarConfig(roomId, payload);
    await saveRoomCalendarSettingsToDb(roomId, {
      syncEnabled: savedServerRoom.syncEnabled
    });

    setRoomCalendarConfigs(prev => ({
      ...prev,
      [roomId]: savedServerRoom
    }));

    const nextRooms = rooms.map(r =>
      r.id === roomId
        ? {
            ...r,
            calendarSyncEnabled: savedServerRoom.syncEnabled
          }
        : r
    );
    setRooms(nextRooms);
    soundAlerts.playSuccess();
    addToast('Room Calendar Saved', 'Room calendar configuration validated and saved.', 'success');
    syncAllRoomsWithGoogleCalendar(nextRooms, selectedDate, false);
    return savedServerRoom;
  };

  // Save Google Calendar sync interval to Supabase + server
  const handleSaveCalendarConfig = async (nextConfig, triggerSync) => {
    if (!isAdmin) return;
    try {
      await saveAppSettingsToDb(nextConfig);
      await saveServerSyncInterval(nextConfig.syncIntervalSeconds).catch(() => {});
      setCalendarConfig(nextConfig);

      if (triggerSync) {
        syncAllRoomsWithGoogleCalendar(rooms, selectedDate, true);
      } else {
        soundAlerts.playSuccess();
        addToast('Settings Saved', 'Sync preferences saved to Supabase.', 'success');
      }
    } catch (err) {
      addToast('Save Failed', err.message || 'Could not save settings to Supabase.', 'critical');
    }
  };

  // Date navigation helpers
  const shiftSelectedDate = (daysDelta) => {
    const d = parseLocalDateString(selectedDate);
    d.setDate(d.getDate() + daysDelta);
    setSelectedDate(toLocalDateString(d));
  };

  // Monitoring Alert Action: Send in-room display chime
  const handleNotifyRoom = (room) => {
    soundAlerts.playWarning30m();
    addToast(
      'In-Room Display Notified',
      `Sent wrap-up chime to ${room.name} (${room.currentBooking?.company})`,
      'info'
    );
  };

  // Manual Start Meeting trigger (clears Client Late state while preserving original Google Calendar endTime)
  const handleStartMeeting = (roomId) => {
    const targetRoom = rooms.find(r => r.id === roomId);
    if (!targetRoom?.currentBooking) return;

    const eventKey = targetRoom.currentBooking.googleEventId || targetRoom.currentBooking.id;
    markMeetingStartedInStorage(eventKey);

    setRooms(prevRooms =>
      prevRooms.map(room => {
        if (room.id !== roomId || !room.currentBooking) return room;
        return {
          ...room,
          currentBooking: {
            ...room.currentBooking,
            meetingStarted: true
          }
        };
      })
    );

    const endFormatted = getRoomTimeDetails(targetRoom, currentTime).endTimeFormatted;
    soundAlerts.playSuccess();
    addToast(
      'Meeting Started',
      `${targetRoom.shortName || targetRoom.name} is now In Use. Timer continues to ${endFormatted}.`,
      'success'
    );
  };

  // Rooms with a configured server-side Secret iCal URL
  const linkedRooms = useMemo(
    () => rooms.filter((r) => Boolean(roomCalendarConfigs[r.id]?.hasSecretIcsUrl)),
    [rooms, roomCalendarConfigs]
  );

  // Number of rooms that have recorded booking history (for LeftSidebar badge)
  const historyRoomsCount = useMemo(
    () => rooms.filter((r) => Array.isArray(r.sessionHistory) && r.sessionHistory.length > 0).length,
    [rooms]
  );

  // Metric counts (based strictly on linked rooms)
  const totalRooms = linkedRooms.length;
  const linkedRoomsCount = linkedRooms.length;
  const occupiedCount = isViewingToday
    ? linkedRooms.filter(r => !!r.currentBooking).length
    : linkedRooms.filter(r => (r.calendarEvents?.length || 0) > 0).length;
  const availableCount = totalRooms - occupiedCount;

  const warningCount30 = isViewingToday
    ? linkedRooms.filter(r => getRoomTimeDetails(r, currentTime).isWarning30).length
    : 0;

  const criticalCount10 = isViewingToday
    ? linkedRooms.filter(r => {
        const details = getRoomTimeDetails(r, currentTime);
        return details.isCritical10 || details.isOverdue;
      }).length
    : 0;

  // Filtered and Sorted Rooms (only linked rooms)
  const filteredRooms = useMemo(() => {
    return linkedRooms.filter(room => {
      const details = getRoomTimeDetails(room, currentTime);
      const isOccupiedOrScheduled = isViewingToday
        ? !!room.currentBooking
        : (room.calendarEvents?.length || 0) > 0;

      if (activeFilter === 'occupied' && !isOccupiedOrScheduled) return false;
      if (activeFilter === 'available' && isOccupiedOrScheduled) return false;
      if (activeFilter === 'warning30' && !details.isWarning30) return false;
      if (activeFilter === 'critical10' && !details.isCritical10 && !details.isOverdue) return false;

      if (selectedFloor !== 'all' && room.floor !== selectedFloor) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = room.name.toLowerCase().includes(query);
        const matchesCode = room.code.toLowerCase().includes(query);
        const matchesCalUrl = room.googleCalendarUrl?.toLowerCase().includes(query);
        const matchesCompany = room.currentBooking?.company?.toLowerCase().includes(query);
        const matchesTitle = room.currentBooking?.title?.toLowerCase().includes(query);
        const matchesUpcoming = room.upcomingBookings?.some(
          ev => ev.company?.toLowerCase().includes(query) || ev.title?.toLowerCase().includes(query)
        );
        if (!matchesName && !matchesCode && !matchesCalUrl && !matchesCompany && !matchesTitle && !matchesUpcoming) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'urgency') {
        const aDetails = getRoomTimeDetails(a, currentTime);
        const bDetails = getRoomTimeDetails(b, currentTime);
        if (a.currentBooking && !b.currentBooking) return -1;
        if (!a.currentBooking && b.currentBooking) return 1;
        if (a.currentBooking && b.currentBooking) {
          return aDetails.remainingSecondsTotal - bDetails.remainingSecondsTotal;
        }
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'capacity') {
        return b.capacity - a.capacity;
      }
      // Default sort: enforce exact LP1 -> LP3 -> LPOG room order
      const aIdx = ROOM_CODE_ORDER.indexOf((a.code || '').toUpperCase());
      const bIdx = ROOM_CODE_ORDER.indexOf((b.code || '').toUpperCase());
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
      if (aIdx !== -1) return -1;
      if (bIdx !== -1) return 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
  }, [linkedRooms, currentTime, isViewingToday, activeFilter, selectedFloor, searchQuery, sortBy]);

  if (isAuthLoading) {
    return (
      <div className="min-h-dvh bg-canvas flex items-center justify-center">
        <div className="h-7 w-7 border-2 border-launchpad-olive dark:border-launchpad-lime border-t-transparent rounded-full animate-spin" aria-label="Loading" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginView
          onLogin={handleLogin}
          theme={theme}
          setTheme={setTheme}
        />
        <Toast toasts={toasts} onDismiss={(id) => setToasts(prev => prev.filter(t => t.id !== id))} />
      </>
    );
  }

  const isCalendarConnected = linkedRoomsCount > 0;
  const selectedDateFormatted = parseLocalDateString(selectedDate).toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col font-sans">

      {/* Top Sticky Header */}
      <Header
        currentTime={currentTime}
        warningCount30={warningCount30}
        criticalCount10={criticalCount10}
        onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
      />

      {/* 3-Column Body: Left Sidebar | Middle (Search + Rooms) | Right Sidebar (Sync + Metrics) */}
      <div className="flex-1 flex flex-col xl:flex-row">

        {/* Left Sidebar Navigation */}
        <LeftSidebar
          viewMode={viewMode}
          setViewMode={setViewMode}
          soundEnabled={soundEnabled}
          setSoundEnabled={setSoundEnabled}
          theme={theme}
          setTheme={setTheme}
          onOpenCalendarSettings={() => { if (isAdmin) setIsCalendarSettingsOpen(true); }}
          currentUser={currentUser}
          isAdmin={isAdmin}
          onLogout={handleLogout}
          linkedRoomsCount={linkedRoomsCount}
          historyRoomsCount={historyRoomsCount}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        {/* Middle Content: Search Bar & Rooms */}
        <main className="flex-1 min-w-0 px-4 lg:px-6 py-5 space-y-5">

          {isDbLoading ? (
            <div className="bg-surface border border-line rounded-lg p-12 text-center max-w-xl mx-auto my-8">
              <div className="h-7 w-7 border-2 border-launchpad-olive dark:border-launchpad-lime border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-medium text-ink-secondary">
                Loading rooms from Supabase...
              </p>
            </div>
          ) : linkedRooms.length === 0 ? (
            /* Clean Onboarding Empty State when no rooms have a calendar URL */
            <div className="bg-surface border border-line rounded-lg p-8 sm:p-12 max-w-xl mx-auto my-8">
              <div className="h-11 w-11 rounded-md bg-launchpad-lime flex items-center justify-center mb-5">
                <LaunchpadLogo className="w-7 h-7" />
              </div>
              <h1 className="text-lg font-bold text-ink">
                No Linked Meeting Rooms Yet
              </h1>
              <p className="text-sm text-ink-secondary mt-2 leading-relaxed max-w-md">
                Only rooms configured with a Secret iCal URL appear on the monitoring dashboard. Configure at least one room feed to begin live monitoring.
              </p>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => setIsCalendarSettingsOpen(true)}
                  className="mt-6 px-4 py-2.5 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink font-bold text-xs border border-[#aebf22] inline-flex items-center gap-2"
                >
                  <Settings2 className="w-4 h-4" aria-hidden="true" />
                  <span>Configure Room Calendar Feeds</span>
                </button>
              ) : (
                <p className="mt-4 text-xs font-mono text-ink-muted">
                  View-only access — ask an Admin to link room calendar feeds.
                </p>
              )}
            </div>
          ) : (
            <>
              {/* Urgent Warning Strip Banner (Today only) */}
              {isViewingToday && (
                <WarningBanner
                  rooms={linkedRooms}
                  currentTime={currentTime}
                  onNotifyRoom={handleNotifyRoom}
                  snoozedAlerts={snoozedAlerts}
                  dismissedAlerts={dismissedAlerts}
                  onSnoozeAlert={handleSnoozeAlert}
                  onDoneAlert={handleDoneAlert}
                />
              )}

              {/* Search & Filter Toolbar (Rooms Grid & Timeline views) */}
              {viewMode !== 'history' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4 border-b border-line">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="search"
                    enterKeyHint="search"
                    aria-label="Search rooms, companies, or meetings"
                    placeholder="Filter by company, meeting title, room name, or code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-surface border border-line-strong rounded-md pl-9 pr-14 py-2 text-xs text-ink placeholder:text-ink-muted hover:border-ink-muted focus:border-ink dark:focus:border-launchpad-lime font-medium"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-muted hover:text-ink px-1.5 py-0.5 rounded"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by location"
                    value={selectedFloor}
                    onChange={(e) => setSelectedFloor(e.target.value)}
                    className="bg-surface border border-line-strong rounded-md px-3 py-2 text-xs text-ink font-semibold hover:border-ink-muted cursor-pointer"
                  >
                    <option value="all">All Locations ({linkedRooms.length})</option>
                    {(() => {
                      const uniqueFloors = Array.from(new Set([...PREFERRED_FLOOR_ORDER, ...linkedRooms.map(r => r.floor)]));
                      const orderedFloors = [
                        ...PREFERRED_FLOOR_ORDER.filter(f => uniqueFloors.includes(f)),
                        ...uniqueFloors.filter(f => !PREFERRED_FLOOR_ORDER.includes(f))
                      ];
                      return orderedFloors.map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ));
                    })()}
                  </select>

                  <select
                    aria-label="Sort rooms"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-surface border border-line-strong rounded-md px-3 py-2 text-xs text-ink font-semibold hover:border-ink-muted cursor-pointer"
                  >
                    <option value="default">Sort: Default</option>
                    <option value="urgency">Sort: Urgent First</option>
                    <option value="name">Sort: Name</option>
                    <option value="capacity">Sort: Capacity</option>
                  </select>
                </div>
              </div>
              )}

              {/* Rooms View Content */}
              {viewMode === 'grid' && (
                <div>
                  {filteredRooms.length === 0 ? (
                    <div className="text-center py-14 px-6 bg-surface border border-line rounded-lg">
                      <Search className="w-5 h-5 text-ink-muted mx-auto mb-2.5" aria-hidden="true" />
                      <h2 className="text-sm font-bold text-ink">No matching meeting rooms</h2>
                      <p className="text-xs text-ink-secondary mt-1 max-w-sm mx-auto">
                        Adjust your search query, clear the location filter, or reset to All Spaces.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveFilter('all');
                          setSelectedFloor('all');
                          setSearchQuery('');
                        }}
                        className="mt-4 px-3.5 py-2 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink text-xs font-bold border border-[#aebf22]"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {(() => {
                        const LAYER_STYLES = {
                          'Launchpad Coworking (LP1)': {
                            band: 'bg-[#dedbc5] dark:bg-[#13130f]',
                            swatch: 'bg-[#b8ad4e]',
                          },
                          'Launchpad Suite (LP3)': {
                            band: 'bg-[#d6dec9] dark:bg-[#111510]',
                            swatch: 'bg-[#7b9042]',
                          },
                          'LPOG (One Griffinstone)': {
                            band: 'bg-[#d3d9cc] dark:bg-[#101310]',
                            swatch: 'bg-[#5c6745]',
                          },
                          'Team Launchpad': {
                            band: 'bg-[#d5dfd0] dark:bg-[#101511]',
                            swatch: 'bg-[#6d8549]',
                          }
                        };

                        const groupsMap = new Map();
                        filteredRooms.forEach(room => {
                          const key = room.floor || 'Other';
                          if (!groupsMap.has(key)) groupsMap.set(key, []);
                          groupsMap.get(key).push(room);
                        });
                        if (
                          !groupsMap.has('Team Launchpad') &&
                          activeFilter === 'all' &&
                          !searchQuery.trim() &&
                          (selectedFloor === 'all' || selectedFloor === 'Team Launchpad')
                        ) {
                          groupsMap.set('Team Launchpad', []);
                        }
                        const orderedKeys = [
                          ...PREFERRED_FLOOR_ORDER.filter(k => groupsMap.has(k)),
                          ...Array.from(groupsMap.keys()).filter(k => !PREFERRED_FLOOR_ORDER.includes(k))
                        ];

                        return orderedKeys.map(floorName => {
                          const groupRooms = groupsMap.get(floorName) || [];
                          const layerStyle = LAYER_STYLES[floorName] || {
                            band: 'bg-[#dcdad0] dark:bg-[#131412]',
                            swatch: 'bg-ink-muted',
                          };

                          return (
                            <section
                              key={floorName}
                              aria-label={floorName}
                              className={`rounded-lg p-4 sm:p-5 space-y-4 ${layerStyle.band}`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`h-2.5 w-2.5 rounded-sm shrink-0 ${layerStyle.swatch}`} aria-hidden="true" />
                                  <h2 className="text-xs font-bold uppercase tracking-wider text-ink truncate">
                                    {floorName}
                                  </h2>
                                </div>
                                <span className="font-mono text-xs tabular-nums text-ink-secondary shrink-0">
                                  {groupRooms.length} {groupRooms.length === 1 ? 'room' : 'rooms'}
                                </span>
                              </div>
                              {groupRooms.length === 0 ? (
                                <div className="rounded-md border border-dashed border-line-strong bg-surface/70 px-4 py-6 text-center text-xs text-ink-secondary">
                                  No linked rooms in <strong>{floorName}</strong> yet.{' '}
                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => setIsCalendarSettingsOpen(true)}
                                      className="font-semibold text-launchpad-olive dark:text-launchpad-lime underline underline-offset-2 hover:opacity-80"
                                    >
                                      Add or link a room via Secret iCal
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                                  {groupRooms.map(room => (
                                    <RoomCard
                                      key={room.id}
                                      room={room}
                                      currentTime={currentTime}
                                      isViewingToday={isViewingToday}
                                      selectedDateFormatted={selectedDateFormatted}
                                      syncStatus={roomSyncStatuses[room.id]}
                                      onNotifyRoom={handleNotifyRoom}
                                      onStartMeeting={handleStartMeeting}
                                      onOpenDetailsModal={(r) => {
                                        setSelectedDetailsRoomId(r.id);
                                        setIsDetailsModalOpen(true);
                                      }}
                                    />
                                  ))}
                                </div>
                              )}
                            </section>
                          );
                        });
                      })()}
                    </div>
                  )}
                </div>
              )}

              {viewMode === 'timeline' && (
                <TimelineView
                  rooms={linkedRooms}
                  currentTime={currentTime}
                  isViewingToday={isViewingToday}
                  selectedDateFormatted={selectedDateFormatted}
                  onSelectRoom={(r) => {
                    setSelectedDetailsRoomId(r.id);
                    setIsDetailsModalOpen(true);
                  }}
                />
              )}

              {viewMode === 'history' && (
                <HistoryView
                  rooms={rooms}
                  onSelectRoom={(r) => {
                    setSelectedDetailsRoomId(r.id);
                    setIsDetailsModalOpen(true);
                  }}
                />
              )}
            </>
          )}

        </main>

        {/* Right Sidebar: Google Calendar Sync, Date Picker & Overview Metrics */}
        <RightSidebar
          isCalendarConnected={isCalendarConnected}
          linkedRoomsCount={linkedRoomsCount}
          lastSyncTime={lastSyncTime}
          isViewingToday={isViewingToday}
          selectedDateFormatted={selectedDateFormatted}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          shiftSelectedDate={shiftSelectedDate}
          todayDateStr={todayDateStr}
          onSyncNow={() => syncAllRoomsWithGoogleCalendar(null, selectedDate, true)}
          isSyncing={isSyncing}
          isAdmin={isAdmin}
          onOpenCalendarSettings={() => { if (isAdmin) setIsCalendarSettingsOpen(true); }}
          totalRooms={totalRooms}
          occupiedCount={occupiedCount}
          availableCount={availableCount}
          warningCount30={warningCount30}
          criticalCount10={criticalCount10}
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
        />

      </div>

      {/* Room Details Modal */}
      <RoomDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedDetailsRoomId(null);
        }}
        room={selectedDetailsRoom}
        currentTime={currentTime}
        isViewingToday={isViewingToday}
        selectedDateFormatted={selectedDateFormatted}
        onNotifyRoom={handleNotifyRoom}
        onStartMeeting={handleStartMeeting}
        onOpenCalendarSettings={
          isAdmin
            ? () => {
                setIsDetailsModalOpen(false);
                setIsCalendarSettingsOpen(true);
              }
            : undefined
        }
      />

      {/* Room-Specific Google Calendar Settings Modal (Admin Only) */}
      {isAdmin && (
        <CalendarSettingsModal
          isOpen={isCalendarSettingsOpen}
          onClose={() => setIsCalendarSettingsOpen(false)}
          rooms={rooms}
          calendarConfig={calendarConfig}
          roomCalendarConfigs={roomCalendarConfigs}
          onSaveRoomCalendarSettings={handleSaveRoomCalendarSettings}
          onSaveConfig={handleSaveCalendarConfig}
          onAddRoom={handleAddRoom}
          onUpdateRoom={handleUpdateRoom}
          onDeleteRoom={handleDeleteRoom}
          isSyncing={isSyncing}
          lastSyncTime={lastSyncTime}
          roomSyncStatuses={roomSyncStatuses}
        />
      )}

      {/* Alert Toasts */}
      <Toast toasts={toasts} onDismiss={(id) => setToasts(prev => prev.filter(t => t.id !== id))} />

      {/* Admin Status Footer */}
      <footer className="border-t border-line bg-surface px-4 lg:px-6 py-2.5 text-xs text-ink-muted">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-launchpad-olive dark:bg-launchpad-lime" aria-hidden="true" />
            <span className="font-semibold text-ink-secondary">Launchpad Room Monitor</span>
            <span aria-hidden="true">·</span>
            <span>
              {isCalendarConnected
                ? `Calendar Sync (${calendarConfig.autoSyncEnabled ? `Every ${calendarConfig.syncIntervalSeconds}s` : 'Manual'})`
                : 'No calendar feeds linked'}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono tabular-nums text-xs text-ink-secondary">
            <span>{linkedRoomsCount} linked</span>
            <span className="text-line-strong" aria-hidden="true">/</span>
            <span>{occupiedCount} {isViewingToday ? 'active' : 'scheduled'}</span>
            <span className="text-line-strong" aria-hidden="true">/</span>
            <span>{availableCount} {isViewingToday ? 'vacant' : 'free'}</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
