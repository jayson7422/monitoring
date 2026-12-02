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
  Edit3,
  ShieldCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { getGoogleCalendarViewUrl } from '../utils/calendarUtils';

function RoomCalendarSettingsRow({
  room,
  serverConfig,
  status,
  isBeingEdited,
  onSaveRoomCalendarSettings,
  onEditRoom,
  onDeleteRoom
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [secretIcsInput, setSecretIcsInput] = useState('');
  const [publicCalendarId, setPublicCalendarId] = useState(
    serverConfig?.publicCalendarId || room.googleCalendarUrl || ''
  );
  const [syncEnabled, setSyncEnabled] = useState(
    serverConfig?.syncEnabled !== undefined
      ? Boolean(serverConfig.syncEnabled)
      : (room.calendarSyncEnabled !== false)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setPublicCalendarId(serverConfig?.publicCalendarId || room.googleCalendarUrl || '');
    setSyncEnabled(
      serverConfig?.syncEnabled !== undefined
        ? Boolean(serverConfig.syncEnabled)
        : (room.calendarSyncEnabled !== false)
    );
  }, [serverConfig, room.googleCalendarUrl, room.calendarSyncEnabled]);

  const hasSecret = Boolean(serverConfig?.hasSecretIcsUrl);
  const isLinked = hasSecret || Boolean(publicCalendarId.trim());

  const handleSave = async (clearSecret = false) => {
    setIsSaving(true);
    setFeedback(null);
    try {
      await onSaveRoomCalendarSettings(room.id, {
        secretIcsUrl: secretIcsInput.trim() || undefined,
        clearSecretIcsUrl: clearSecret,
        publicCalendarId: publicCalendarId.trim(),
        syncEnabled
      });
      setSecretIcsInput('');
      setFeedback({
        type: 'success',
        text: clearSecret
          ? 'Secret iCal URL cleared for this room.'
          : 'Room calendar settings saved.'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to save room calendar settings.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className={`p-3.5 rounded-2xl border transition ${
        isBeingEdited
          ? 'bg-lime-50/50 border-[#b8ce35] dark:bg-[#d4eb52]/10 dark:border-[#d4eb52]/50'
          : 'bg-slate-50 dark:bg-neutral-900/50 border-slate-200 dark:border-neutral-800'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-neutral-800 text-slate-800 dark:text-neutral-200 shrink-0">
              {room.code}
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {room.shortName || room.name}
            </span>
            {hasSecret && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 dark:bg-[#d4eb52]/15 dark:text-[#d4eb52]">
                <ShieldCheck className="w-3 h-3" />
                Secret ICS Saved
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1 flex flex-wrap items-center gap-2">
            <span>{room.floor}</span>
            <span>•</span>
            <span>{room.capacity} seats</span>
            <span>•</span>
            <span className={isLinked ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-slate-400'}>
              {isLinked ? (syncEnabled ? 'Calendar configured' : 'Sync disabled') : 'No calendar linked'}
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
          ) : status?.state === 'disabled' ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 dark:bg-neutral-800 dark:text-neutral-400">
              Disabled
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
            onClick={() => setIsExpanded(prev => !prev)}
            className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-xs font-bold text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition flex items-center gap-1"
          >
            <Calendar className="w-3.5 h-3.5 text-[#718c06] dark:text-[#d4eb52]" />
            <span>Calendar</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => onEditRoom(room)}
            className="p-1.5 rounded-xl bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
            title="Edit room metadata"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          {publicCalendarId.trim() && (
            <a
              href={getGoogleCalendarViewUrl(publicCalendarId)}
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

      {isExpanded && (
        <div className="mt-3.5 pt-3.5 border-t border-slate-200/80 dark:border-neutral-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                Secret iCal URL (server-side only)
              </label>
              <input
                type="password"
                value={secretIcsInput}
                onChange={(e) => setSecretIcsInput(e.target.value)}
                placeholder={
                  hasSecret
                    ? `Saved (${serverConfig.secretUrlMasked}) — enter new URL to replace`
                    : 'https://calendar.google.com/calendar/ical/.../private-.../basic.ics'
                }
                autoComplete="off"
                className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-neutral-400 mb-1">
                Public Calendar ID
              </label>
              <input
                type="text"
                value={publicCalendarId}
                onChange={(e) => setPublicCalendarId(e.target.value)}
                placeholder="c_...@group.calendar.google.com"
                className="w-full rounded-xl bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#718c06] dark:focus:border-[#d4eb52]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-neutral-200">
              <input
                type="checkbox"
                checked={syncEnabled}
                onChange={(e) => setSyncEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-[#718c06]"
              />
              <span>Enable Calendar Synchronization</span>
            </label>

            <div className="flex items-center gap-2">
              {hasSecret && (
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  disabled={isSaving}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-neutral-700 text-xs font-bold text-slate-600 dark:text-neutral-300 hover:bg-slate-200/60 dark:hover:bg-neutral-800 transition"
                >
                  Clear Secret
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={isSaving}
                className="px-3.5 py-1.5 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs border border-[#b8ce35] transition disabled:opacity-60 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`text-xs px-3 py-2 rounded-xl border ${
                feedback.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-500/30 dark:text-red-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-[#d4eb52]/10 dark:border-[#d4eb52]/30 dark:text-[#d4eb52]'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CalendarSettingsModal({
  isOpen,
  onClose,
  rooms,
  calendarConfig,
  roomCalendarConfigs = {},
  onSaveRoomCalendarSettings,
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

  // Add / Edit Room metadata form state
  const [formMode, setFormMode] = useState(null); // null | 'add' | 'edit'
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [roomName, setRoomName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [roomFloor, setRoomFloor] = useState('');
  const [roomCapacity, setRoomCapacity] = useState(6);
  const [roomType, setRoomType] = useState('Meeting Room');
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

  const linkedCount = rooms.filter((r) => {
    const cfg = roomCalendarConfigs[r.id];
    return Boolean(cfg?.hasSecretIcsUrl || cfg?.publicCalendarId || r.googleCalendarUrl?.trim());
  }).length;

  const openAddForm = () => {
    setFormMode('add');
    setEditingRoomId(null);
    setRoomName('');
    setRoomCode('');
    setRoomFloor('');
    setRoomCapacity(6);
    setRoomType('Meeting Room');
  };

  const openEditForm = (room) => {
    setFormMode('edit');
    setEditingRoomId(room.id);
    setRoomName(room.shortName || room.name || '');
    setRoomCode(room.code || '');
    setRoomFloor(room.floor || '');
    setRoomCapacity(room.capacity || 6);
    setRoomType(room.type || 'Meeting Room');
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
          googleCalendarUrl: '',
          sortOrder: rooms.length + 1
        });
      } else if (formMode === 'edit' && editingRoomId && onUpdateRoom) {
        await onUpdateRoom(editingRoomId, {
          name: roomName.trim(),
          shortName: roomName.trim(),
          code: roomCode.trim(),
          floor: roomFloor.trim() || 'Main Floor',
          capacity: Number(roomCapacity) || 6,
          type: roomType.trim() || 'Meeting Room'
        });
      }
      closeRoomForm();
    } finally {
      setIsSubmittingRoom(false);
    }
  };

  const handleSaveGlobalInterval = (triggerSync = false) => {
    onSaveConfig(
      {
        autoSyncEnabled,
        syncIntervalSeconds: Number(syncIntervalSeconds) || 60
      },
      triggerSync
    );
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
                Room-Specific Google Calendar Settings
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Configure an independent Secret iCal URL, Public Calendar ID, and sync toggle for each room.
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

          {/* Status & Sync Now Banner */}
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
                    ? `${linkedCount} of ${rooms.length} Rooms Configured`
                    : 'No Room Calendars Configured Yet'}
                </div>
                <div className="text-slate-600 dark:text-neutral-400 mt-0.5">
                  {linkedCount > 0
                    ? `Each room syncs independently using its own credentials.${lastSyncTime ? ` Last synced: ${new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}`
                    : 'Click Calendar on any room below to set its Secret iCal URL or Public Calendar ID.'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSaveGlobalInterval(true)}
              disabled={isSyncing}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800 text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5 shrink-0 shadow-sm disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync All Rooms'}</span>
            </button>
          </div>

          {/* Background Polling Cadence */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-900/50 border border-slate-200 dark:border-neutral-800">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700 dark:text-neutral-200">
              <input
                type="checkbox"
                checked={autoSyncEnabled}
                onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-[#718c06]"
              />
              <span>Automatic Background Polling</span>
            </label>

            <div className="flex items-center gap-2 text-xs">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-600 dark:text-neutral-400 font-medium">Interval:</span>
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
              <button
                type="button"
                onClick={() => handleSaveGlobalInterval(false)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-700 text-xs font-bold text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
              >
                Apply
              </button>
            </div>
          </div>

          {/* Add / Edit Room Metadata Form */}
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

          {/* Dynamic Per-Room Calendar Settings List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700 dark:text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#718c06] dark:text-[#d4eb52]" />
                <span>Rooms &amp; Independent Calendar Feeds ({rooms.length})</span>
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
                No rooms found in your Supabase <code className="font-mono">rooms</code> table yet. Click <strong>Add Room</strong> above or run <code className="font-mono">supabase/schema.sql</code>.
              </div>
            ) : (
              <div className="space-y-2.5">
                {rooms.map((room) => (
                  <RoomCalendarSettingsRow
                    key={room.id}
                    room={room}
                    serverConfig={roomCalendarConfigs[room.id]}
                    status={roomSyncStatuses?.[room.id]}
                    isBeingEdited={formMode === 'edit' && editingRoomId === room.id}
                    onSaveRoomCalendarSettings={onSaveRoomCalendarSettings}
                    onEditRoom={openEditForm}
                    onDeleteRoom={onDeleteRoom}
                  />
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
