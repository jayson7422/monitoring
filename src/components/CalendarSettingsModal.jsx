import React, { useState, useEffect, useRef, useId } from 'react';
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

  const secretId = useId();
  const publicId = useId();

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
    <li
      className={`px-4 py-3.5 transition-colors ${
        isBeingEdited ? 'bg-launchpad-olive-soft/45 dark:bg-launchpad-lime/10' : 'bg-surface'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-semibold text-ink-muted shrink-0">
              {room.code}
            </span>
            <span className="text-xs font-bold text-ink truncate">
              {room.shortName || room.name}
            </span>
            {hasSecret && (
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-launchpad-olive-soft/80 text-launchpad-olive dark:bg-launchpad-lime/15 dark:text-launchpad-lime border border-launchpad-olive/20 dark:border-launchpad-lime/25">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                <span>Secret ICS</span>
              </span>
            )}
          </div>
          <div className="text-xs text-ink-muted mt-0.5 flex flex-wrap items-center gap-1.5">
            <span>{room.floor}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{room.capacity} seats</span>
            <span aria-hidden="true">·</span>
            <span className={isLinked ? 'text-ink-secondary font-medium' : 'text-ink-muted'}>
              {isLinked ? (syncEnabled ? 'Configured' : 'Sync paused') : 'Unlinked'}
            </span>
          </div>
          {status?.state === 'error' && status.error && (
            <div className="text-xs text-rose-700 dark:text-rose-400 font-medium mt-1">
              {status.error}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0 self-end sm:self-center">
          {status?.state === 'synced' ? (
            <span className="font-mono text-xs font-semibold text-launchpad-olive dark:text-launchpad-lime tabular-nums mr-1">
              {status.count} {status.count === 1 ? 'event' : 'events'}
            </span>
          ) : status?.state === 'disabled' ? (
            <span className="font-mono text-xs text-ink-muted mr-1">Paused</span>
          ) : status?.state === 'error' ? (
            <span
              className="font-mono text-xs font-semibold text-rose-700 dark:text-rose-400 mr-1"
              title={status.error}
            >
              Error
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => setIsExpanded(prev => !prev)}
            aria-expanded={isExpanded}
            className="px-2.5 py-1.5 rounded-md bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink inline-flex items-center gap-1"
          >
            <Calendar className="w-3.5 h-3.5 text-launchpad-olive dark:text-launchpad-lime" aria-hidden="true" />
            <span>Calendar</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => onEditRoom(room)}
            className="p-1.5 rounded-md bg-surface hover:bg-subtle border border-line text-ink-secondary hover:text-ink"
            title="Edit room metadata"
            aria-label={`Edit ${room.name}`}
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {publicCalendarId.trim() && (
            <a
              href={getGoogleCalendarViewUrl(publicCalendarId)}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-md bg-surface hover:bg-subtle border border-line text-ink-muted hover:text-ink"
              title="Open in Google Calendar"
              aria-label={`Open ${room.name} in Google Calendar`}
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}

          {onDeleteRoom && (
            <button
              type="button"
              onClick={() => onDeleteRoom(room.id)}
              className="p-1.5 rounded-md bg-surface hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-line text-ink-muted hover:text-rose-700 dark:hover:text-rose-400"
              title="Delete room"
              aria-label={`Delete ${room.name}`}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="mt-3.5 pt-3.5 border-t border-line space-y-3 bg-elevated -mx-4 px-4 pb-1 -mb-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={secretId} className="block text-xs font-semibold text-ink-secondary mb-1">
                Secret iCal URL (server-side only)
              </label>
              <input
                id={secretId}
                type="password"
                value={secretIcsInput}
                onChange={(e) => setSecretIcsInput(e.target.value)}
                placeholder={
                  hasSecret
                    ? `Saved (${serverConfig.secretUrlMasked}) — paste to replace`
                    : 'https://calendar.google.com/calendar/ical/.../basic.ics'
                }
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-md bg-surface border border-line-strong px-3 py-2 text-xs font-mono text-ink placeholder:text-ink-muted"
              />
            </div>

            <div>
              <label htmlFor={publicId} className="block text-xs font-semibold text-ink-secondary mb-1">
                Public Calendar ID
              </label>
              <input
                id={publicId}
                type="text"
                value={publicCalendarId}
                onChange={(e) => setPublicCalendarId(e.target.value)}
                placeholder="c_...@group.calendar.google.com"
                spellCheck={false}
                className="w-full rounded-md bg-surface border border-line-strong px-3 py-2 text-xs font-mono text-ink placeholder:text-ink-muted"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={syncEnabled}
                onChange={(e) => setSyncEnabled(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Enable calendar synchronization</span>
            </label>

            <div className="flex items-center gap-2">
              {hasSecret && (
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  disabled={isSaving}
                  className="px-3 py-1.5 rounded-md border border-line-strong bg-surface hover:bg-subtle text-xs font-semibold text-ink-secondary hover:text-ink disabled:opacity-60"
                >
                  Clear Secret
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={isSaving}
                className="px-3.5 py-1.5 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink font-bold text-xs border border-[#aebf22] disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>
          </div>

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`text-xs px-3 py-2 rounded-md border border-l-[3px] ${
                feedback.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 border-l-rose-600 text-rose-800 dark:text-rose-200'
                  : 'bg-surface border-line border-l-launchpad-olive dark:border-l-launchpad-lime text-ink'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>
      )}
    </li>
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

  const dialogRef = useRef(null);
  const wasOpenRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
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

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setAutoSyncEnabled(calendarConfig.autoSyncEnabled ?? true);
      setSyncIntervalSeconds(calendarConfig.syncIntervalSeconds || 60);
      setFormMode(rooms.length === 0 ? 'add' : null);
      setEditingRoomId(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, calendarConfig, rooms.length]);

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
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => {
        if (isOpen && onClose) onClose();
      }}
      className="app-dialog w-[min(50rem,calc(100vw-2rem))]"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-line bg-elevated flex items-start justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-md bg-launchpad-lime flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4 text-launchpad-lime-ink" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 id={titleId} className="text-base font-bold text-ink">
              Room Calendar Feeds &amp; Sync
            </h1>
            <p className="text-xs text-ink-muted mt-0.5">
              Configure an independent Secret iCal URL, Public Calendar ID, and sync toggle per room.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close calendar settings"
          className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-subtle shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-6 space-y-5 overflow-y-auto">
        {/* Status & Sync All Bar */}
        <div className={`p-3.5 rounded-md border border-l-[3px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          linkedCount > 0
            ? 'bg-elevated border-line border-l-launchpad-olive dark:border-l-launchpad-lime'
            : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 border-l-amber-600 dark:border-l-amber-400'
        }`}>
          <div className="flex items-start gap-2.5 min-w-0">
            {linkedCount > 0 ? (
              <CheckCircle2 className="w-4 h-4 text-launchpad-olive dark:text-launchpad-lime shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="text-xs min-w-0">
              <div className="font-bold text-ink">
                {linkedCount > 0
                  ? `${linkedCount} of ${rooms.length} Rooms Configured`
                  : 'No Room Calendars Configured Yet'}
              </div>
              <div className="text-ink-secondary mt-0.5">
                {linkedCount > 0
                  ? `Each room syncs independently using its own credentials.${lastSyncTime ? ` Last synced ${new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}.` : ''}`
                  : 'Select Calendar on any room below to set its Secret iCal URL or Public Calendar ID.'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSaveGlobalInterval(true)}
            disabled={isSyncing}
            className="px-3 py-1.5 rounded-md bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isSyncing ? 'Syncing...' : 'Sync All Rooms'}</span>
          </button>
        </div>

        {/* Global Polling Cadence */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-3.5 py-3 rounded-md bg-elevated border border-line">
          <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={autoSyncEnabled}
              onChange={(e) => setAutoSyncEnabled(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span>Automatic background polling</span>
          </label>

          <div className="flex items-center gap-2 text-xs">
            <Clock className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
            <label htmlFor="sync-interval" className="text-ink-secondary font-medium">
              Interval:
            </label>
            <select
              id="sync-interval"
              value={syncIntervalSeconds}
              onChange={(e) => setSyncIntervalSeconds(Number(e.target.value))}
              disabled={!autoSyncEnabled}
              className="bg-surface border border-line-strong rounded-md px-2.5 py-1 text-xs font-semibold text-ink disabled:opacity-50"
            >
              <option value={15}>15 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={60}>1 minute</option>
              <option value={300}>5 minutes</option>
            </select>
            <button
              type="button"
              onClick={() => handleSaveGlobalInterval(false)}
              className="px-2.5 py-1 rounded-md bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink"
            >
              Apply
            </button>
          </div>
        </div>

        {/* Add / Edit Room Metadata Form */}
        {formMode && (
          <form
            onSubmit={handleRoomFormSubmit}
            className="p-4 rounded-md bg-elevated border border-line-strong space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-mono font-bold text-ink uppercase tracking-wider">
                {formMode === 'add' ? 'Add New Room' : `Edit Room (${roomCode})`}
              </h2>
              <button
                type="button"
                onClick={closeRoomForm}
                className="text-xs font-semibold text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="room-name" className="block text-xs font-semibold text-ink-secondary mb-1">
                  Room Name
                </label>
                <input
                  id="room-name"
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="e.g. Astra 1"
                  required
                  className="w-full rounded-md bg-surface border border-line-strong px-3 py-2 text-xs text-ink placeholder:text-ink-muted"
                />
              </div>

              <div>
                <label htmlFor="room-code" className="block text-xs font-semibold text-ink-secondary mb-1">
                  Room Code
                </label>
                <input
                  id="room-code"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder="e.g. LP3-A1"
                  required
                  spellCheck={false}
                  className="w-full rounded-md bg-surface border border-line-strong px-3 py-2 text-xs font-mono text-ink placeholder:text-ink-muted"
                />
              </div>

              <div>
                <label htmlFor="room-capacity" className="block text-xs font-semibold text-ink-secondary mb-1">
                  Seats
                </label>
                <input
                  id="room-capacity"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={roomCapacity}
                  onChange={(e) => setRoomCapacity(e.target.value)}
                  className="w-full rounded-md bg-surface border border-line-strong px-3 py-2 text-xs font-mono text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="room-floor" className="block text-xs font-semibold text-ink-secondary mb-1">
                  Location / Floor
                </label>
                <input
                  id="room-floor"
                  type="text"
                  value={roomFloor}
                  onChange={(e) => setRoomFloor(e.target.value)}
                  placeholder="e.g. Launchpad Suite (LP3)"
                  className="w-full rounded-md bg-surface border border-line-strong px-3 py-2 text-xs text-ink placeholder:text-ink-muted"
                />
              </div>

              <div>
                <label htmlFor="room-type" className="block text-xs font-semibold text-ink-secondary mb-1">
                  Room Type
                </label>
                <input
                  id="room-type"
                  type="text"
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  placeholder="e.g. Meeting Room"
                  className="w-full rounded-md bg-surface border border-line-strong px-3 py-2 text-xs text-ink placeholder:text-ink-muted"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeRoomForm}
                className="px-3 py-1.5 rounded-md text-xs font-semibold text-ink-secondary hover:bg-subtle hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingRoom}
                className="px-4 py-1.5 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink font-bold text-xs border border-[#aebf22] disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSubmittingRoom ? 'Saving...' : formMode === 'add' ? 'Create Room' : 'Save Room'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Dynamic Per-Room Calendar Settings List */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-launchpad-olive dark:text-launchpad-lime" aria-hidden="true" />
              <span>Rooms &amp; Independent Feeds ({rooms.length})</span>
            </h2>

            <button
              type="button"
              onClick={openAddForm}
              className="px-3 py-1.5 rounded-md bg-subtle hover:bg-line/70 border border-line text-xs font-semibold text-ink inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Room</span>
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="p-6 rounded-md bg-elevated border border-line text-center text-xs text-ink-secondary">
              No rooms found in your Supabase <code className="font-mono text-ink">rooms</code> table yet. Click <strong>Add Room</strong> above or run <code className="font-mono text-ink">supabase/schema.sql</code>.
            </div>
          ) : (
            <ul className="border border-line rounded-md divide-y divide-line overflow-hidden">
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
            </ul>
          )}
        </section>
      </div>
    </dialog>
  );
}
