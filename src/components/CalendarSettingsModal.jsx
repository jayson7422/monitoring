import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Calendar,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Save,
  Link2,
  Clock,
  Plus,
  Trash2,
  Edit3
} from 'lucide-react';
import { getGoogleCalendarViewUrl, parseCalendarUrlList } from '../utils/calendarUtils';

export default function CalendarSettingsModal({
  isOpen,
  onClose,
  rooms,
  calendarConfig,
  onSaveConfig,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  isSyncing,
  lastSyncTime,
  roomSyncStatuses
}) {
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(calendarConfig.autoSyncEnabled ?? true);
  const [syncIntervalSeconds, setSyncIntervalSeconds] = useState(calendarConfig.syncIntervalSeconds || 60);

  // Add / Edit Room form state (only shown when adding or editing a specific room)
  const [formMode, setFormMode] = useState(null); // null | 'add' | 'edit'
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [roomName, setRoomName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [roomFloor, setRoomFloor] = useState('');
  const [roomCapacity, setRoomCapacity] = useState(6);
  const [roomType, setRoomType] = useState('Meeting Room');
  const [roomUrl, setRoomUrl] = useState('');
  const [isSubmittingRoom, setIsSubmittingRoom] = useState(false);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setAutoSyncEnabled(calendarConfig.autoSyncEnabled ?? true);
      setSyncIntervalSeconds(calendarConfig.syncIntervalSeconds || 60);
      setFormMode(rooms.length === 0 ? 'add' : null);
      setEditingRoomId(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, calendarConfig, rooms.length]);

  if (!isOpen) return null;

  const linkedCount = rooms.filter(r => Boolean(r.googleCalendarUrl?.trim())).length;

  const openAddForm = () => {
    setFormMode('add');
    setEditingRoomId(null);
    setRoomName('');
    setRoomCode('');
    setRoomFloor('');
    setRoomCapacity(6);
    setRoomType('Meeting Room');
    setRoomUrl('');
  };

  const openEditForm = (room) => {
    setFormMode('edit');
    setEditingRoomId(room.id);
    setRoomName(room.shortName || room.name || '');
    setRoomCode(room.code || '');
    setRoomFloor(room.floor || '');
    setRoomCapacity(room.capacity || 6);
    setRoomType(room.type || 'Meeting Room');
    setRoomUrl(room.googleCalendarUrl || '');
  };

  const closeRoomForm = () => {
    setFormMode(null);
    setEditingRoomId(null);
  };

  const handleRoomFormSubmit = async (e) => {
    e.preventDefault();
    if (!roomName.trim() || !roomCode.trim()) return;

    setIsSubmittingRoom(true);
    try {
      if (formMode === 'add' && onAddRoom) {
        await onAddRoom({
          name: roomName.trim(),
          code: roomCode.trim(),
          floor: roomFloor.trim() || 'Main Floor',
          capacity: Number(roomCapacity) || 6,
          type: roomType.trim() || 'Meeting Room',
          googleCalendarUrl: roomUrl.trim(),
          sortOrder: rooms.length + 1
        });
      } else if (formMode === 'edit' && editingRoomId && onUpdateRoom) {
        await onUpdateRoom(editingRoomId, {
          name: roomName.trim(),
          shortName: roomName.trim(),
          code: roomCode.trim(),
          floor: roomFloor.trim() || 'Main Floor',
          capacity: Number(roomCapacity) || 6,
          type: roomType.trim() || 'Meeting Room',
          googleCalendarUrl: roomUrl.trim()
        });
      }
      closeRoomForm();
    } finally {
      setIsSubmittingRoom(false);
    }
  };

  const handleSaveSettings = (triggerSync = false) => {
    const nextConfig = {
      autoSyncEnabled,
      syncIntervalSeconds: Number(syncIntervalSeconds) || 60
    };
    onSaveConfig(nextConfig, triggerSync);
    if (!triggerSync) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">

        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-neutral-800 flex items-start justify-between bg-slate-50 dark:bg-neutral-900">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#d4eb52] border-2 border-[#b8ce35] flex items-center justify-center shadow-sm shrink-0">
              <Calendar className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Rooms &amp; Google Calendar Feeds
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Manage room details and link each room to its Google Calendar Public or Secret iCal URL.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-neutral-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">

          {/* Status Banner */}
          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            linkedCount > 0
              ? 'bg-emerald-50/70 border-emerald-200 dark:bg-[#d4eb52]/10 dark:border-[#d4eb52]/30'
              : 'bg-amber-50/80 border-amber-200 dark:bg-amber-950/20 dark:border-amber-500/30'
          }`}>
            <div className="flex items-start gap-2.5">
              {linkedCount > 0 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#d4eb52] shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="text-xs">
                <div className="font-bold text-slate-900 dark:text-white">
                  {linkedCount > 0
                    ? `${linkedCount} of ${rooms.length} Rooms Linked`
                    : 'No Room Calendar URLs Linked Yet'}
                </div>
                <div className="text-slate-600 dark:text-neutral-400 mt-0.5">
                  {linkedCount > 0
                    ? `Events sync automatically from each room's Google Calendar feed.${lastSyncTime ? ` Last synced: ${new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}`
                    : 'Click Edit on any room below to paste its Secret iCal (.ics) or Public URL.'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSaveSettings(true)}
              disabled={isSyncing}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800 text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5 shrink-0 shadow-sm disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>

          {/* Auto-Sync Interval */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-900/50 border border-slate-200 dark:border-neutral-800">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700 dark:text-neutral-200">
              <input
                type="checkbox"
                checked={autoSyncEnabled}
                onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-[#718c06]"
              />
              <span>Enable Automatic Background Sync</span>
            </label>

            <div className="flex items-center gap-2 text-xs">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-600 dark:text-neutral-400 font-medium">Refresh every:</span>
              <select
                value={syncIntervalSeconds}
                onChange={(e) => setSyncIntervalSeconds(Number(e.target.value))}
                disabled={!autoSyncEnabled}
                className="bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-800 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-white disabled:opacity-50"
              >
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>1 minute</option>
                <option value={300}>5 minutes</option>
              </select>
            </div>
          </div>

          {/* Add / Edit Room Form (shown only when Add or Edit is clicked) */}
          {formMode && (
            <form
              onSubmit={handleRoomFormSubmit}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                  {formMode === 'add' ? 'Add New Room' : `Edit Room (${roomCode})`}
                </span>
                <button
                  type="button"
                  onClick={closeRoomForm}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-neutral-400 dark:hover:text-white"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                    Room Name
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g. Astra 1"
                    required
                    className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                    Room Code / ID
                  </label>
                  <input
                    type="text"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value)}
                    placeholder="e.g. LP3-A1"
                    required
                    className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                    Seats
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={roomCapacity}
                    onChange={(e) => setRoomCapacity(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                    Location / Floor
                  </label>
                  <input
                    type="text"
                    value={roomFloor}
                    onChange={(e) => setRoomFloor(e.target.value)}
                    placeholder="e.g. Launchpad Suite (LP3)"
                    className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                    Room Type
                  </label>
                  <input
                    type="text"
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    placeholder="e.g. Meeting Room"
                    className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                  Secret iCal (.ics) or Public Calendar URL(s)
                  <span className="font-normal text-slate-400 dark:text-neutral-500 ml-1">
                    (For combined rooms, paste multiple URLs — one per line)
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={roomUrl}
                  onChange={(e) => setRoomUrl(e.target.value)}
                  placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
                  className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52] resize-y"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeRoomForm}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-neutral-300 hover:bg-slate-200/60 dark:hover:bg-neutral-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRoom}
                  className="px-4 py-2 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs border border-[#b8ce35] transition disabled:opacity-60 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSubmittingRoom ? 'Saving...' : formMode === 'add' ? 'Create Room' : 'Save Room'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Clean Rooms List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700 dark:text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#718c06] dark:text-[#d4eb52]" />
                <span>Configured Rooms ({rooms.length})</span>
              </h3>

              <button
                type="button"
                onClick={openAddForm}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs font-bold text-slate-800 dark:text-white transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Room</span>
              </button>
            </div>

            {rooms.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center text-xs text-slate-500 dark:text-neutral-400">
                No rooms found in your Supabase <code className="font-mono">rooms</code> table yet. Click <strong>Add Room</strong> above or run <code className="font-mono">supabase/schema.sql</code> in your Supabase SQL Editor.
              </div>
            ) : (
              <div className="space-y-2">
                {rooms.map((room) => {
                  const status = roomSyncStatuses?.[room.id];
                  const feedCount = parseCalendarUrlList(room.googleCalendarUrl).length;
                  const isBeingEdited = formMode === 'edit' && editingRoomId === room.id;

                  return (
                    <div
                      key={room.id}
                      className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                        isBeingEdited
                          ? 'bg-lime-50/50 border-[#b8ce35] dark:bg-[#d4eb52]/10 dark:border-[#d4eb52]/50'
                          : 'bg-slate-50 dark:bg-neutral-900/50 border-slate-200 dark:border-neutral-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-neutral-800 text-slate-800 dark:text-neutral-200 shrink-0">
                            {room.code}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {room.shortName || room.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 flex flex-wrap items-center gap-2">
                          <span>{room.floor}</span>
                          <span>•</span>
                          <span>{room.capacity} seats</span>
                          <span>•</span>
                          <span className={feedCount > 0 ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-slate-400'}>
                            {feedCount > 0 ? `${feedCount} ${feedCount === 1 ? 'feed' : 'feeds'} linked` : 'No calendar linked'}
                          </span>
                        </div>
                        {status?.state === 'error' && status.error && (
                          <div className="text-[10px] text-red-600 dark:text-red-400 font-medium mt-1">
                            {status.error}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {status?.state === 'synced' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-[#d4eb52]/20 dark:text-[#d4eb52]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{status.count} {status.count === 1 ? 'event' : 'events'}</span>
                          </span>
                        ) : status?.state === 'error' ? (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300"
                            title={status.error}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>Sync Error</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-medium px-1.5">Unlinked</span>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditForm(room)}
                          className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-xs font-bold text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition flex items-center gap-1"
                          title="Edit room details & calendar URLs"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {feedCount > 0 && (
                          <a
                            href={getGoogleCalendarViewUrl(room.googleCalendarUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-xl bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition"
                            title="Open in Google Calendar"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}

                        {onDeleteRoom && (
                          <button
                            type="button"
                            onClick={() => onDeleteRoom(room.id)}
                            className="p-1.5 rounded-xl bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition"
                            title="Delete room"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-neutral-300 hover:bg-slate-200/60 dark:hover:bg-neutral-800 transition"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => handleSaveSettings(false)}
            className="px-5 py-2 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs shadow-md shadow-lime-500/20 border border-[#b8ce35] transition flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Sync Preferences</span>
          </button>
        </div>

      </div>
    </div>
  );
}
