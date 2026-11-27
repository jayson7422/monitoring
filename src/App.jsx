import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Grid3X3, 
  Layers, 
  Calendar, 
  RotateCcw, 
  Sparkles,
  SlidersHorizontal,
  BellRing,
  Building2
} from 'lucide-react';
import Header from './components/Header';
import AdminMetrics from './components/AdminMetrics';
import WarningBanner from './components/WarningBanner';
import RoomCard from './components/RoomCard';
import FloorPlanView from './components/FloorPlanView';
import TimelineView from './components/TimelineView';
import BookingModal from './components/BookingModal';
import RoomDetailsModal from './components/RoomDetailsModal';
import SelectRoomModal from './components/SelectRoomModal';
import EditBookingModal from './components/EditBookingModal';
import Toast from './components/Toast';
import LoginView from './components/LoginView';
import { generateInitialRooms } from './data/initialRooms';
import { getRoomTimeDetails, formatTimeDisplay } from './utils/timeUtils';
import { soundAlerts } from './utils/sound';

export default function App() {
  // Theme Mode: 'light' (default) or 'dark'
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('launchpad-theme') || 'light';
  });

  // Keep HTML document class in sync with theme state
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('launchpad-theme', theme);
  }, [theme]);

  // Authenticated user session state (ensures privacy)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('launchpad-user') || sessionStorage.getItem('launchpad-user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const handleLogin = (user, remember) => {
    setCurrentUser(user);
    if (remember) {
      localStorage.setItem('launchpad-user', JSON.stringify(user));
      sessionStorage.removeItem('launchpad-user');
    } else {
      sessionStorage.setItem('launchpad-user', JSON.stringify(user));
      localStorage.removeItem('launchpad-user');
    }
    soundAlerts.playSuccess();
    addToast('Access Granted', `Welcome back, ${user.name}!`, 'success');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('launchpad-user');
    sessionStorage.removeItem('launchpad-user');
    addToast('Logged Out', 'You have been safely signed out of the monitor portal.', 'info');
  };

  // Current simulated or live time
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [isLiveTime, setIsLiveTime] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Core Room State
  const [rooms, setRooms] = useState(() => generateInitialRooms(new Date()));

  // Active filters and views
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'occupied', 'available', 'warning30', 'critical10'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFloor, setSelectedFloor] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid', 'floorplan', 'timeline'
  const [sortBy, setSortBy] = useState('default'); // 'default', 'urgency', 'name', 'capacity'

  // Modals state
  const [isSelectRoomModalOpen, setIsSelectRoomModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedBookingRoom, setSelectedBookingRoom] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedDetailsRoom, setSelectedDetailsRoom] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEditRoom, setSelectedEditRoom] = useState(null);

  // Toast notifications
  const [toasts, setToasts] = useState([]);

  // Track past warning states to trigger audio and toasts only upon state transitions
  const roomWarningStates = useRef(new Map());

  const addToast = (title, message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev.slice(-3), { id, title, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  // Clock tick (every 1 second)
  useEffect(() => {
    let interval = null;
    if (isLiveTime) {
      interval = setInterval(() => {
        setCurrentTime(prev => new Date(prev.getTime() + 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isLiveTime]);

  // Monitor rooms for warning state transitions (30m warning and 10m critical alert)
  // Only applies to meetings that have been manually started (isStarted === true)
  useEffect(() => {
    rooms.forEach(room => {
      if (!room.currentBooking || !room.currentBooking.isStarted) {
        roomWarningStates.current.delete(room.id);
        return;
      }

      const details = getRoomTimeDetails(room, currentTime);
      const prevStatus = roomWarningStates.current.get(room.id);

      // Transition to 10m Critical
      if (details.isCritical10 && prevStatus !== 'critical-10') {
        roomWarningStates.current.set(room.id, 'critical-10');
        soundAlerts.playCritical10m();
        addToast(
          `🚨 10-Min Critical Alert: ${room.name}`,
          `${room.currentBooking.company}'s booking has only ${details.remainingMinutes} minutes left!`,
          'critical'
        );
      } 
      // Transition to 30m Warning
      else if (details.isWarning30 && prevStatus !== 'warning-30' && prevStatus !== 'critical-10') {
        roomWarningStates.current.set(room.id, 'warning-30');
        soundAlerts.playWarning30m();
        addToast(
          `⚠️ 30-Min Wrap-up Warning: ${room.name}`,
          `${room.currentBooking.company}'s booking ends in ~30 minutes (${details.endTimeFormatted}).`,
          'warning'
        );
      } 
      else if (!details.isCritical10 && !details.isWarning30) {
        roomWarningStates.current.set(room.id, 'normal');
      }
    });
  }, [currentTime, rooms]);

  // Keep sound service in sync with state
  useEffect(() => {
    soundAlerts.enabled = soundEnabled;
  }, [soundEnabled]);

  // Manual time adjustment
  const adjustTimeMinutes = (minutes) => {
    setCurrentTime(prev => new Date(prev.getTime() + minutes * 60 * 1000));
  };

  // Reset demo
  const resetToNow = () => {
    const now = new Date();
    setCurrentTime(now);
    setRooms(generateInitialRooms(now));
    roomWarningStates.current.clear();
    addToast('Simulation Reset', 'Reset to initial demo scenario with real-time clock', 'success');
  };

  // Room Actions
  const handleExtendBooking = (roomId, extraMinutes) => {
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.id !== roomId || !room.currentBooking) return room;
      const currentEnd = new Date(room.currentBooking.endTime).getTime();
      const newEnd = new Date(currentEnd + extraMinutes * 60 * 1000).toISOString();
      return {
        ...room,
        currentBooking: {
          ...room.currentBooking,
          endTime: newEnd,
          extendedCount: (room.currentBooking.extendedCount || 0) + 1
        }
      };
    }));
    soundAlerts.playSuccess();
    addToast('Booking Extended', `Extended session by +${extraMinutes} minutes`, 'success');
  };

  const handleEndBooking = (roomId) => {
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.id !== roomId || !room.currentBooking) return room;
      const booking = room.currentBooking;
      const actualEndTime = new Date(currentTime).toISOString();
      const startMs = new Date(booking.actualStartTime || booking.startTime).getTime();
      const endMs = new Date(actualEndTime).getTime();
      const durationMinutes = Math.max(1, Math.round((endMs - startMs) / (1000 * 60)));

      const historyEntry = {
        id: booking.id || `hist-${Date.now()}`,
        company: booking.company,
        organizer: booking.organizer || 'Unknown',
        title: booking.title || '',
        scheduledStart: booking.startTime,
        actualStart: booking.actualStartTime || booking.startTime,
        actualEnd: actualEndTime,
        durationMinutes,
        wasLate: Boolean(
          booking.actualStartTime &&
          new Date(booking.actualStartTime).getTime() > new Date(booking.startTime).getTime() + 60000
        ),
      };

      return {
        ...room,
        currentBooking: null,
        sessionHistory: [historyEntry, ...(room.sessionHistory || [])].slice(0, 10),
      };
    }));
    roomWarningStates.current.delete(roomId);
    soundAlerts.playSuccess();
    addToast('Room Freed', 'Session concluded. History recorded.', 'success');
  };

  const handleNotifyRoom = (room) => {
    soundAlerts.playWarning30m();
    addToast(
      'In-Room Display Notified',
      `Sent wrap-up chime to ${room.name} (${room.currentBooking?.company})`,
      'info'
    );
  };

  const handleCreateBooking = (roomId, newBooking) => {
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        currentBooking: newBooking
      };
    }));
    soundAlerts.playSuccess();
    const targetRoom = rooms.find(r => r.id === roomId);
    const startMsg = newBooking.isStarted 
      ? `Started active session for ${targetRoom?.name} (${newBooking.company})`
      : `Reserved ${targetRoom?.name} for ${newBooking.company} (Awaiting Manual Start)`;
    addToast('Booking Confirmed', startMsg, 'success');
  };

  const handleUpdateBooking = (roomId, updatedBooking) => {
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        currentBooking: updatedBooking
      };
    }));
    soundAlerts.playSuccess();
    addToast('Reservation Updated', `Saved changes for ${updatedBooking.company}`, 'success');
  };

  const handleTransferBooking = (sourceRoomId, targetRoomId, updatedBooking, reason) => {
    const sourceRoom = rooms.find(r => r.id === sourceRoomId);
    const targetRoom = rooms.find(r => r.id === targetRoomId);

    setRooms(prevRooms => prevRooms.map(room => {
      if (room.id === sourceRoomId) {
        return {
          ...room,
          currentBooking: null
        };
      }
      if (room.id === targetRoomId) {
        return {
          ...room,
          currentBooking: updatedBooking
        };
      }
      return room;
    }));

    roomWarningStates.current.delete(sourceRoomId);
    soundAlerts.playSuccess();
    addToast(
      'Meeting Transferred',
      `Transferred from ${sourceRoom?.name} to ${targetRoom?.name} (${reason})`,
      'success'
    );
  };

  // Manual meeting start trigger (meetings never start automatically)
  // Strictly preserves the scheduled endTime so that late arrivals still end on time for subsequent meetings!
  const handleStartBooking = (roomId) => {
    let bookingCompany = '';
    let scheduledEndFormatted = '';
    let remainingMinutes = 0;
    let wasLate = false;

    setRooms(prevRooms => prevRooms.map(room => {
      if (room.id !== roomId || !room.currentBooking) return room;
      const currentBooking = room.currentBooking;
      bookingCompany = currentBooking.company;
      const now = currentTime.getTime();
      const scheduledStart = new Date(currentBooking.startTime).getTime();
      const scheduledEnd = new Date(currentBooking.endTime).getTime();

      // If scheduledEnd is in the future, strictly keep scheduledEnd so subsequent meetings are respected!
      // If the scheduled slot has already elapsed, allocate a minimum 15-minute session from now.
      const targetEndTime = scheduledEnd > now 
        ? currentBooking.endTime 
        : new Date(now + 15 * 60 * 1000).toISOString();

      scheduledEndFormatted = formatTimeDisplay(targetEndTime);
      remainingMinutes = Math.max(0, Math.round((new Date(targetEndTime).getTime() - now) / (1000 * 60)));
      wasLate = now > scheduledStart + 60 * 1000;

      return {
        ...room,
        currentBooking: {
          ...currentBooking,
          isStarted: true,
          actualStartTime: new Date(now).toISOString(),
          // Preserve original scheduled startTime & endTime
          startTime: currentBooking.startTime,
          endTime: targetEndTime
        }
      };
    }));

    soundAlerts.playSuccess();
    const targetRoom = rooms.find(r => r.id === roomId);
    const msg = wasLate 
      ? `Started for ${targetRoom?.name || 'Room'} (${bookingCompany}). Late check-in: concludes strictly at scheduled ${scheduledEndFormatted} (${remainingMinutes}m remaining).`
      : `Session started for ${targetRoom?.name || 'Room'} (${bookingCompany}). Concludes at ${scheduledEndFormatted}.`;

    addToast('Meeting Started', msg, 'success');
  };

  // Metric counts
  const totalRooms = rooms.length;
  const inSessionCount = rooms.filter(r => !!r.currentBooking && r.currentBooking.isStarted).length;
  const pendingCount = rooms.filter(r => !!r.currentBooking && !r.currentBooking.isStarted).length;
  const occupiedCount = rooms.filter(r => !!r.currentBooking).length;
  const availableCount = totalRooms - occupiedCount;
  
  const warningCount30 = rooms.filter(r => {
    const details = getRoomTimeDetails(r, currentTime);
    return details.isWarning30;
  }).length;

  const criticalCount10 = rooms.filter(r => {
    const details = getRoomTimeDetails(r, currentTime);
    return details.isCritical10 || details.isOverdue;
  }).length;

  // Filtered and Sorted Rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter(room => {
      const details = getRoomTimeDetails(room, currentTime);
      const isBooked = !!room.currentBooking;

      // Status Filter
      if (activeFilter === 'occupied' && !isBooked) return false;
      if (activeFilter === 'available' && isBooked) return false;
      if (activeFilter === 'warning30' && !details.isWarning30) return false;
      if (activeFilter === 'critical10' && !details.isCritical10 && !details.isOverdue) return false;

      // Floor Filter
      if (selectedFloor !== 'all' && room.floor !== selectedFloor) return false;

      // Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = room.name.toLowerCase().includes(query);
        const matchesCode = room.code.toLowerCase().includes(query);
        const matchesCompany = room.currentBooking?.company?.toLowerCase().includes(query);
        const matchesTitle = room.currentBooking?.title?.toLowerCase().includes(query);
        if (!matchesName && !matchesCode && !matchesCompany && !matchesTitle) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'urgency') {
        const aDetails = getRoomTimeDetails(a, currentTime);
        const bDetails = getRoomTimeDetails(b, currentTime);
        // Put booked rooms with lowest remaining time first, followed by available rooms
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
      return 0;
    });
  }, [rooms, currentTime, activeFilter, selectedFloor, searchQuery, sortBy]);

  // If not authenticated, guard the page with the Launchpad Login View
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

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans selection:bg-[#d4eb52] selection:text-slate-950 transition-colors duration-200">
      
      {/* Top Sticky Header */}
      <Header
        currentTime={currentTime}
        isLiveTime={isLiveTime}
        setIsLiveTime={setIsLiveTime}
        adjustTimeMinutes={adjustTimeMinutes}
        resetToNow={resetToNow}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
        theme={theme}
        setTheme={setTheme}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenBookingModal={() => {
          setIsSelectRoomModalOpen(true);
        }}
        warningCount30={warningCount30}
        criticalCount10={criticalCount10}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 space-y-6">
        
        {/* Urgent Warning Strip Banner (Visible when rooms enter 30m or 10m threshold) */}
        <WarningBanner
          rooms={rooms}
          currentTime={currentTime}
          onExtendBooking={handleExtendBooking}
          onEndBooking={handleEndBooking}
          onNotifyRoom={handleNotifyRoom}
        />

        {/* Dashboard Top Metrics */}
        <AdminMetrics
          totalRooms={totalRooms}
          occupiedCount={occupiedCount}
          availableCount={availableCount}
          inSessionCount={inSessionCount}
          pendingCount={pendingCount}
          warningCount30={warningCount30}
          criticalCount10={criticalCount10}
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
        />

        {/* Controls Toolbar: Search, Filters, Floor selector, View Toggles */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm dark:shadow-md backdrop-blur-sm">
          
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by company, meeting title, room name or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-lime-500 dark:focus:border-emerald-500 focus:bg-white transition font-medium"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-800 dark:hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          {/* Filter Pills & Selectors */}
          <div className="flex flex-wrap items-center gap-2.5">
            
            {/* Location selector */}
            <select
              value={selectedFloor}
              onChange={(e) => setSelectedFloor(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-lime-500 dark:focus:border-emerald-500 font-bold"
            >
              <option value="all">All Locations ({rooms.length} Rooms)</option>
              {Array.from(new Set(rooms.map(r => r.floor))).map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            {/* Sort selector */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-lime-500 dark:focus:border-emerald-500 font-bold"
            >
              <option value="default">Sort: Default Order (1 to {rooms.length})</option>
              <option value="urgency">Sort: Urgent / Expiry First</option>
              <option value="name">Sort: Room Name</option>
              <option value="capacity">Sort: Largest Capacity</option>
            </select>

            {/* View Mode Tabs */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  viewMode === 'grid' 
                    ? 'bg-[#d4eb52] text-slate-950 shadow-sm border border-[#b8ce35] dark:bg-emerald-600 dark:text-white dark:border-transparent' 
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
                title="Grid Cards View"
              >
                <Grid3X3 className="w-4 h-4" />
                <span className="hidden sm:inline">Grid</span>
              </button>

              <button
                onClick={() => setViewMode('floorplan')}
                className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  viewMode === 'floorplan' 
                    ? 'bg-[#d4eb52] text-slate-950 shadow-sm border border-[#b8ce35] dark:bg-emerald-600 dark:text-white dark:border-transparent' 
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
                title="Interactive Floor Plan Map"
              >
                <Layers className="w-4 h-4" />
                <span className="hidden sm:inline">Floor Plan</span>
              </button>

              <button
                onClick={() => setViewMode('timeline')}
                className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  viewMode === 'timeline' 
                    ? 'bg-[#d4eb52] text-slate-950 shadow-sm border border-[#b8ce35] dark:bg-emerald-600 dark:text-white dark:border-transparent' 
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
                title="Daily Timeline / Gantt Schedule"
              >
                <Calendar className="w-4 h-4" />
                <span className="hidden sm:inline">Timeline</span>
              </button>
            </div>

          </div>

        </div>

        {/* View Content Rendering */}
        {viewMode === 'grid' && (
          <div>
            {filteredRooms.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm">
                <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 mx-auto mb-3">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">No Meeting Rooms Found</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Try adjusting your search criteria, clearing the location filter, or selecting "Total Spaces".
                </p>
                <button
                  onClick={() => {
                    setActiveFilter('all');
                    setSelectedFloor('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 text-xs font-bold shadow-sm transition border border-[#b8ce35]"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredRooms.map(room => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    currentTime={currentTime}
                    onExtendBooking={handleExtendBooking}
                    onEndBooking={handleEndBooking}
                    onNotifyRoom={handleNotifyRoom}
                    onStartBooking={handleStartBooking}
                    onOpenBookingModal={(r) => {
                      setSelectedBookingRoom(r);
                      setIsBookingModalOpen(true);
                    }}
                    onOpenDetailsModal={(r) => {
                      setSelectedDetailsRoom(r);
                      setIsDetailsModalOpen(true);
                    }}
                    onOpenEditModal={(r) => {
                      setSelectedEditRoom(r);
                      setIsEditModalOpen(true);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {viewMode === 'floorplan' && (
          <FloorPlanView
            rooms={rooms}
            currentTime={currentTime}
            onSelectRoom={(r) => {
              setSelectedDetailsRoom(r);
              setIsDetailsModalOpen(true);
            }}
            onOpenBookingModal={(r) => {
              setSelectedBookingRoom(r);
              setIsBookingModalOpen(true);
            }}
          />
        )}

        {viewMode === 'timeline' && (
          <TimelineView
            rooms={rooms}
            currentTime={currentTime}
            onSelectRoom={(r) => {
              setSelectedDetailsRoom(r);
              setIsDetailsModalOpen(true);
            }}
            onOpenBookingModal={(r) => {
              setSelectedBookingRoom(r);
              setIsBookingModalOpen(true);
            }}
          />
        )}

      </main>

      {/* Select Room Modal (Step 1 when clicking Book Room in Header) */}
      <SelectRoomModal
        isOpen={isSelectRoomModalOpen}
        onClose={() => setIsSelectRoomModalOpen(false)}
        rooms={rooms}
        onSelectRoom={(r) => {
          setIsSelectRoomModalOpen(false);
          setSelectedBookingRoom(r);
          setIsBookingModalOpen(true);
        }}
      />

      {/* Booking Modal */}
      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={() => {
          setIsBookingModalOpen(false);
          setSelectedBookingRoom(null);
        }}
        rooms={rooms}
        preselectedRoom={selectedBookingRoom}
        currentTime={currentTime}
        onCreateBooking={handleCreateBooking}
      />

      {/* Room Details Modal */}
      <RoomDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedDetailsRoom(null);
        }}
        room={selectedDetailsRoom}
        currentTime={currentTime}
        onExtendBooking={handleExtendBooking}
        onEndBooking={handleEndBooking}
        onNotifyRoom={handleNotifyRoom}
        onStartBooking={handleStartBooking}
        onOpenBookingModal={(r) => {
          setSelectedBookingRoom(r);
          setIsBookingModalOpen(true);
        }}
        onOpenEditModal={(r) => {
          setSelectedEditRoom(r);
          setIsEditModalOpen(true);
        }}
      />

      {/* Edit / Reassign Reservation Modal (Contingency Handling) */}
      <EditBookingModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedEditRoom(null);
        }}
        room={selectedEditRoom}
        rooms={rooms}
        onUpdateBooking={handleUpdateBooking}
        onTransferBooking={handleTransferBooking}
      />

      {/* Alert Toasts */}
      <Toast toasts={toasts} onDismiss={(id) => setToasts(prev => prev.filter(t => t.id !== id))} />

      {/* Admin Status Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-900 bg-white/80 dark:bg-slate-950/80 px-4 py-3 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#8fae12] dark:bg-emerald-500"></span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">Launchpad Admin Monitoring Console</span>
            <span>•</span>
            <span>Manual Session Activation • 30m & 10m Warnings</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            <span>{inSessionCount} In Session</span>
            <span>•</span>
            <span>{pendingCount} Awaiting Start</span>
            <span>•</span>
            <span>{availableCount} Available</span>
            <span>•</span>
            <span>{criticalCount10 + warningCount30} Alerting</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
