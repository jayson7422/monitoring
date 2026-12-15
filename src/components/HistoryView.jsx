import React, { useMemo, useState } from 'react';
import {
  History,
  Search,
  Clock,
  Users,
  Building2,
  CalendarDays,
  ArrowUpRight,
  RotateCcw
} from 'lucide-react';

function formatDuration(minutes) {
  const mins = Math.max(0, Number(minutes) || 0);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export default function HistoryView({ rooms = [], onSelectRoom }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [selectedRoomId, setSelectedRoomId] = useState('all');
  const [dateRange, setDateRange] = useState('all'); // 'all' | 'today' | '7d' | '30d'
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest' | 'duration' | 'room'

  // Rooms that actually have recorded booking history
  const roomsWithHistory = useMemo(() => {
    return rooms
      .filter((r) => Array.isArray(r.sessionHistory) && r.sessionHistory.length > 0)
      .map((r) => ({
        ...r,
        historyCount: r.sessionHistory.length,
        latestEndMs: Math.max(
          ...r.sessionHistory.map((h) => new Date(h.actualEnd).getTime() || 0)
        )
      }))
      .sort((a, b) => b.historyCount - a.historyCount || a.name.localeCompare(b.name));
  }, [rooms]);

  // Distinct locations among rooms that have history
  const availableLocations = useMemo(() => {
    return Array.from(new Set(roomsWithHistory.map((r) => r.floor || 'Other'))).sort();
  }, [roomsWithHistory]);

  // Rooms eligible for the room selector given the currently selected location
  const roomsForLocation = useMemo(() => {
    if (selectedLocation === 'all') return roomsWithHistory;
    return roomsWithHistory.filter((r) => (r.floor || 'Other') === selectedLocation);
  }, [roomsWithHistory, selectedLocation]);

  // Flattened booking history rows (only for rooms with history)
  const allEntries = useMemo(() => {
    const list = [];
    roomsWithHistory.forEach((room) => {
      (room.sessionHistory || []).forEach((entry) => {
        const startMs = new Date(entry.actualStart).getTime() || 0;
        const endMs = new Date(entry.actualEnd).getTime() || 0;
        list.push({
          ...entry,
          room,
          roomId: room.id,
          roomName: room.shortName || room.name,
          roomCode: room.code,
          roomFloor: room.floor || 'Other',
          startMs,
          endMs
        });
      });
    });
    return list;
  }, [roomsWithHistory]);

  const filteredEntries = useMemo(() => {
    const now = new Date();
    const startOfTodayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgoMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
    const q = searchQuery.trim().toLowerCase();

    return allEntries
      .filter((item) => {
        if (selectedLocation !== 'all' && item.roomFloor !== selectedLocation) return false;
        if (selectedRoomId !== 'all' && item.roomId !== selectedRoomId) return false;

        if (dateRange === 'today' && item.endMs < startOfTodayMs) return false;
        if (dateRange === '7d' && item.endMs < sevenDaysAgoMs) return false;
        if (dateRange === '30d' && item.endMs < thirtyDaysAgoMs) return false;

        if (q) {
          const matchesRoom = item.roomName.toLowerCase().includes(q) || item.roomCode.toLowerCase().includes(q);
          const matchesFloor = item.roomFloor.toLowerCase().includes(q);
          const matchesCompany = (item.company || '').toLowerCase().includes(q);
          const matchesTitle = (item.title || '').toLowerCase().includes(q);
          const matchesOrganizer = (item.organizer || '').toLowerCase().includes(q);
          if (!matchesRoom && !matchesFloor && !matchesCompany && !matchesTitle && !matchesOrganizer) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'oldest') return a.endMs - b.endMs;
        if (sortOrder === 'duration') return (b.durationMinutes || 0) - (a.durationMinutes || 0);
        if (sortOrder === 'room') return a.roomName.localeCompare(b.roomName) || b.endMs - a.endMs;
        return b.endMs - a.endMs;
      });
  }, [allEntries, selectedLocation, selectedRoomId, dateRange, searchQuery, sortOrder]);

  const totalFilteredMinutes = useMemo(
    () => filteredEntries.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0),
    [filteredEntries]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedLocation !== 'all' ||
    selectedRoomId !== 'all' ||
    dateRange !== 'all' ||
    sortOrder !== 'newest';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedLocation('all');
    setSelectedRoomId('all');
    setDateRange('all');
    setSortOrder('newest');
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="bg-surface border border-line rounded-lg p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-launchpad-olive dark:text-launchpad-lime shrink-0" aria-hidden="true" />
              <h1 className="text-base font-bold text-ink">
                Booked Rooms History
              </h1>
            </div>
            <p className="text-xs text-ink-secondary mt-1">
              Dedicated log of completed room bookings. Filter by room, location, or date range to inspect booked spaces.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums">
            <span className="px-2.5 py-1 rounded bg-elevated border border-line text-ink font-semibold">
              {roomsWithHistory.length} {roomsWithHistory.length === 1 ? 'room' : 'rooms'} with history
            </span>
            <span className="px-2.5 py-1 rounded bg-elevated border border-line text-ink-secondary">
              {filteredEntries.length} {filteredEntries.length === 1 ? 'booking' : 'bookings'} · {formatDuration(totalFilteredMinutes)}
            </span>
          </div>
        </div>

        {/* Quick Room Pills: Easily identify which rooms have booking history */}
        {roomsWithHistory.length > 0 && (
          <div className="pt-3 border-t border-line space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Rooms with Booking History
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedRoomId('all')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  selectedRoomId === 'all'
                    ? 'bg-launchpad-lime text-launchpad-lime-ink border-[#aebf22]'
                    : 'bg-elevated text-ink-secondary border-line hover:text-ink hover:bg-subtle'
                }`}
              >
                All Booked Rooms ({allEntries.length})
              </button>

              {roomsForLocation.map((room) => {
                const isSelected = selectedRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoomId(isSelected ? 'all' : room.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                      isSelected
                        ? 'bg-launchpad-lime text-launchpad-lime-ink border-[#aebf22]'
                        : 'bg-surface text-ink border-line hover:bg-subtle'
                    }`}
                  >
                    <span className="font-mono text-[11px] opacity-80">{room.code}</span>
                    <span>{room.shortName || room.name}</span>
                    <span className={`font-mono text-[11px] tabular-nums px-1.5 py-0.2 rounded ${
                      isSelected
                        ? 'bg-black/15 text-launchpad-lime-ink'
                        : 'bg-subtle text-ink-secondary'
                    }`}>
                      {room.historyCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Admin Filter Controls */}
        <div className="pt-3 border-t border-line flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search booking history"
              placeholder="Search company, meeting title, host, room name, or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-elevated border border-line-strong rounded-md pl-9 pr-14 py-2 text-xs text-ink placeholder:text-ink-muted hover:border-ink-muted focus:border-ink dark:focus:border-launchpad-lime font-medium"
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
              aria-label="Filter history by location"
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                setSelectedRoomId('all');
              }}
              className="bg-elevated border border-line-strong rounded-md px-3 py-2 text-xs text-ink font-semibold hover:border-ink-muted cursor-pointer"
            >
              <option value="all">All Locations ({availableLocations.length})</option>
              {availableLocations.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            <select
              aria-label="Filter history by room"
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="bg-elevated border border-line-strong rounded-md px-3 py-2 text-xs text-ink font-semibold hover:border-ink-muted cursor-pointer"
            >
              <option value="all">All Rooms with History ({roomsForLocation.length})</option>
              {roomsForLocation.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.code} · {room.shortName || room.name} ({room.historyCount})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter history by date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-elevated border border-line-strong rounded-md px-3 py-2 text-xs text-ink font-semibold hover:border-ink-muted cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            <select
              aria-label="Sort booking history"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="bg-elevated border border-line-strong rounded-md px-3 py-2 text-xs text-ink font-semibold hover:border-ink-muted cursor-pointer"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="duration">Sort: Longest Duration</option>
              <option value="room">Sort: Room Name</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-2 rounded-md bg-subtle hover:bg-line/70 border border-line-strong text-xs font-semibold text-ink inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Booking History List */}
      {roomsWithHistory.length === 0 ? (
        <div className="bg-surface border border-line rounded-lg p-12 text-center shadow-sm">
          <History className="w-6 h-6 text-ink-muted mx-auto mb-2.5" aria-hidden="true" />
          <h2 className="text-sm font-bold text-ink">No Booked Room History Yet</h2>
          <p className="text-xs text-ink-secondary mt-1 max-w-md mx-auto">
            Completed meetings from your linked Google Calendars will automatically be logged here once sessions finish.
          </p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-surface border border-line rounded-lg p-12 text-center shadow-sm">
          <Search className="w-5 h-5 text-ink-muted mx-auto mb-2.5" aria-hidden="true" />
          <h2 className="text-sm font-bold text-ink">No matching booking records</h2>
          <p className="text-xs text-ink-secondary mt-1 max-w-sm mx-auto">
            Try clearing your search query or adjusting the room, location, or date filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-3.5 py-2 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink text-xs font-bold border border-[#aebf22]"
          >
            Reset History Filters
          </button>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-lg overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-elevated border-b border-line text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                  <th className="py-2.5 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-2.5 px-4 font-semibold">Room &amp; Location</th>
                  <th className="py-2.5 px-4 font-semibold">Booking / Client</th>
                  <th className="py-2.5 px-4 font-semibold">Host</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Duration</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Room</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {filteredEntries.map((entry) => {
                  const start = new Date(entry.actualStart);
                  const end = new Date(entry.actualEnd);
                  return (
                    <tr
                      key={`${entry.roomId}-${entry.id}`}
                      className="hover:bg-elevated/70 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums">
                        <div className="font-semibold text-ink inline-flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                          <span>
                            {start.toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                        <div className="text-ink-muted mt-0.5 pl-5">
                          {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink flex items-center gap-1.5">
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-subtle border border-line text-ink-secondary">
                            {entry.roomCode}
                          </span>
                          <span>{entry.roomName}</span>
                        </div>
                        <div className="text-ink-muted mt-0.5 inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{entry.roomFloor}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 max-w-[280px]">
                        <div className="font-semibold text-ink truncate" title={entry.company || entry.title}>
                          {entry.company || entry.title || 'Reserved Session'}
                        </div>
                        {entry.title && entry.title !== entry.company && (
                          <div className="text-ink-secondary truncate mt-0.5" title={entry.title}>
                            {entry.title}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-ink-secondary">{entry.organizer || 'Calendar Host'}</div>
                        {entry.attendees && (
                          <div className="text-ink-muted font-mono tabular-nums mt-0.5 inline-flex items-center gap-1">
                            <Users className="w-3 h-3" aria-hidden="true" />
                            <span>{entry.attendees} ppl</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-right font-mono font-semibold tabular-nums text-ink">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-elevated border border-line">
                          <Clock className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                          <span>{formatDuration(entry.durationMinutes)}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        {onSelectRoom && (
                          <button
                            type="button"
                            onClick={() => onSelectRoom(entry.room)}
                            className="px-2.5 py-1 rounded bg-surface hover:bg-subtle border border-line text-xs font-semibold text-ink inline-flex items-center gap-1"
                          >
                            <span>Details</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
