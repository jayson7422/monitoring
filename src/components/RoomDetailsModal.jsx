import React from 'react';
import {
  X,
  Briefcase,
  Calendar,
  Bell,
  CheckCircle2,
  ExternalLink,
  CalendarDays,
  Settings2,
  History
} from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';
import { getGoogleCalendarViewUrl } from '../utils/calendarUtils';

export default function RoomDetailsModal({
  isOpen,
  onClose,
  room,
  currentTime,
  isViewingToday = true,
  selectedDateFormatted = 'Today',
  onNotifyRoom,
  onOpenCalendarSettings
}) {
  if (!isOpen || !room) return null;

  const timeDetails = getRoomTimeDetails(room, currentTime);
  const isBooked = !!room.currentBooking;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800/80 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">

        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-neutral-800 flex items-start justify-between bg-slate-50 dark:bg-neutral-900">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-200/80 text-slate-800 dark:bg-neutral-900 dark:text-neutral-300 border border-slate-300 dark:border-neutral-800">
                {room.code}
              </span>
              <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">{room.floor} • {room.zone}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1.5">
              {room.name}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-3 py-1 rounded-full border shadow-sm ${
              timeDetails.isCritical10
                ? 'bg-red-600 text-white animate-pulse'
                : timeDetails.isWarning30
                ? 'bg-amber-400 text-slate-950 font-black'
                : isBooked
                ? 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30'
                : 'bg-lime-100 text-lime-900 border-lime-300 dark:bg-[#d4eb52]/20 dark:text-[#d4eb52] dark:border-[#d4eb52]/30'
            }`}>
              {timeDetails.statusLabel}
            </span>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-neutral-900 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 space-y-6 overflow-y-auto">

          {/* Linked Google Calendar Public URL Bar */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Linked Google Calendar Public URL</span>
              </div>
              <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                {room.googleCalendarUrl || 'Not configured'}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onOpenCalendarSettings && (
                <button
                  onClick={onOpenCalendarSettings}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800 text-xs font-bold text-slate-700 dark:text-neutral-200 flex items-center gap-1.5"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Edit URL</span>
                </button>
              )}
              {room.googleCalendarUrl && (
                <a
                  href={getGoogleCalendarViewUrl(room.googleCalendarUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <span>Open Calendar</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Active Session or Vacant State */}
          {isBooked ? (
            <div className={`rounded-2xl p-5 border ${
              timeDetails.isCritical10
                ? 'bg-red-50 border-red-300 text-red-950 dark:bg-red-950/30 dark:border-red-500/60'
                : timeDetails.isWarning30
                ? 'bg-amber-50 border-amber-300 text-amber-950 dark:bg-amber-950/20 dark:border-amber-500/50'
                : 'bg-slate-50 border-slate-200 dark:bg-neutral-900/60 dark:border-neutral-800/60'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live Session In Progress (Auto-Synced)
                </span>
                <span className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  timeDetails.isCritical10 ? 'bg-red-600 text-white' : timeDetails.isWarning30 ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-200 text-slate-800 dark:bg-neutral-800 dark:text-neutral-200'
                }`}>
                  {timeDetails.remainingFormatted} Left
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                {room.currentBooking.company}
              </h3>
              <p className="text-sm text-slate-700 dark:text-neutral-300 font-medium mt-1">
                {room.currentBooking.title}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-3 border-t border-slate-200 dark:border-neutral-800/60 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-neutral-400 block font-medium">Session Organizer</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{room.currentBooking.organizer}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-neutral-400 block font-medium">Source</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{room.currentBooking.organizerRole || 'Google Calendar'}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-neutral-400 block font-medium">Attendees</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{room.currentBooking.attendees} people</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-neutral-800/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-600 dark:text-neutral-400">
                    {timeDetails.startTimeFormatted} → {timeDetails.endTimeFormatted}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {timeDetails.elapsedMinutes}m elapsed / {timeDetails.totalMinutes}m total
                  </span>
                </div>

                <div className="h-2 w-full bg-slate-200 dark:bg-neutral-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${
                      timeDetails.isCritical10 ? 'bg-red-500' : timeDetails.isWarning30 ? 'bg-amber-500' : 'bg-sky-500'
                    }`}
                    style={{ width: `${timeDetails.progressPercent}%` }}
                  />
                </div>
              </div>

              {room.currentBooking.notes && (
                <div className="mt-4 text-xs bg-white dark:bg-neutral-950/60 p-3 rounded-xl border border-slate-200 dark:border-neutral-800/60 text-slate-600 dark:text-neutral-400">
                  <strong className="text-slate-800 dark:text-neutral-300">Event Notes:</strong> {room.currentBooking.notes}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-neutral-800/60 flex flex-wrap items-center justify-end gap-2">
                {room.currentBooking.htmlLink && (
                  <a
                    href={room.currentBooking.htmlLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-800 text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>View Event</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                )}

                <button
                  onClick={() => onNotifyRoom(room)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 border border-slate-300 dark:border-neutral-800 text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Bell className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Send In-Room Chime</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-6 bg-lime-50/60 border border-lime-200 dark:bg-[#d4eb52]/10 dark:border-[#d4eb52]/20 text-center space-y-2">
              <div className="h-12 w-12 rounded-full bg-lime-200/60 dark:bg-[#d4eb52]/20 text-lime-900 dark:text-[#d4eb52] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-[#d4eb52]">Room is Vacant & Clear</h3>
              <p className="text-xs text-slate-600 dark:text-neutral-400 max-w-sm mx-auto">
                No active event is scheduled on this room&apos;s linked Google Calendar at this time.
              </p>
            </div>
          )}

          {/* Upcoming / Scheduled Calendar Events */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>
                {isViewingToday
                  ? `Upcoming Today (${room.upcomingBookings?.length || 0})`
                  : `Scheduled on ${selectedDateFormatted} (${room.upcomingBookings?.length || 0})`}
              </span>
            </h4>

            {room.upcomingBookings && room.upcomingBookings.length > 0 ? (
              <div className="space-y-2">
                {room.upcomingBookings.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-amber-950 dark:text-amber-100 truncate">{ev.title || ev.company}</div>
                      <div className="text-amber-800/80 dark:text-amber-200/70 truncate">
                        {ev.company} • Host: {ev.organizer}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-amber-900 dark:text-amber-300 shrink-0">
                      {new Date(ev.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(ev.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900/40 border border-slate-200 dark:border-neutral-800 text-xs text-slate-500 dark:text-neutral-400">
                No further events scheduled for today on this calendar.
              </div>
            )}
          </div>

          {/* Rental History */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              <span>Rental History ({room.sessionHistory?.length || 0})</span>
            </h4>

            {room.sessionHistory && room.sessionHistory.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {room.sessionHistory.slice(0, 15).map((entry) => {
                  const start = new Date(entry.actualStart);
                  const end = new Date(entry.actualEnd);
                  return (
                    <div
                      key={entry.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900/50 border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{entry.title || entry.company}</div>
                        <div className="text-slate-500 dark:text-neutral-400 truncate">
                          {start.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} • Host: {entry.organizer}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-slate-700 dark:text-neutral-300">
                          {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-neutral-400">
                          {entry.durationMinutes} min
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900/40 border border-slate-200 dark:border-neutral-800 text-xs text-slate-500 dark:text-neutral-400">
                No completed rentals recorded for this room yet.
              </div>
            )}
          </div>

          {/* Room Specs */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-700 dark:text-neutral-400 uppercase tracking-wider">
              Space Specifications
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900/40 border border-slate-200 dark:border-neutral-800">
                <div className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium">Max Capacity</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{room.capacity} Persons</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900/40 border border-slate-200 dark:border-neutral-800">
                <div className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium">Room Type</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{room.type}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-900/40 border border-slate-200 dark:border-neutral-800">
                <div className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium">Location</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{room.floor}</div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
