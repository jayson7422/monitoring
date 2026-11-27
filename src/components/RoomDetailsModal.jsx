import React from 'react';
import { 
  X, 
  Clock, 
  Users, 
  MapPin, 
  Briefcase, 
  Calendar, 
  Flame, 
  AlertTriangle, 
  FastForward, 
  LogOut, 
  Bell, 
  CheckCircle2, 
  Tv, 
  ShieldAlert,
  Play,
  Edit3,
  ExternalLink
} from 'lucide-react';
import { getRoomTimeDetails } from '../utils/timeUtils';
import { createGoogleCalendarUrl } from '../utils/calendarUtils';

export default function RoomDetailsModal({ 
  isOpen, 
  onClose, 
  room, 
  currentTime, 
  onExtendBooking, 
  onEndBooking, 
  onNotifyRoom, 
  onOpenBookingModal,
  onStartBooking,
  onOpenEditModal
}) {
  if (!isOpen || !room) return null;

  const timeDetails = getRoomTimeDetails(room, currentTime);
  const isBooked = !!room.currentBooking;
  const isLive = isBooked && timeDetails.isStarted;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header with Room Badge and Close */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between bg-slate-50 dark:bg-slate-850">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-200/80 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                {room.code}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{room.floor} • {room.zone}</span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5 flex items-center gap-2">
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
                : 'bg-lime-100 text-lime-900 border-lime-300 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30'
            }`}>
              {timeDetails.statusLabel}
            </span>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 space-y-6 overflow-y-auto">
          
          {/* Active or Reserved Booking Box if Booked */}
          {isBooked ? (
            isLive ? (
              /* LIVE IN-SESSION MEETING */
              <div className={`rounded-2xl p-5 border ${
                timeDetails.isCritical10 
                  ? 'bg-red-50 border-red-300 text-red-950 dark:bg-red-950/30 dark:border-red-500/60' 
                  : timeDetails.isWarning30 
                  ? 'bg-amber-50 border-amber-300 text-amber-950 dark:bg-amber-950/20 dark:border-amber-500/50' 
                  : 'bg-slate-50 border-slate-200 dark:bg-slate-800/60 dark:border-slate-700/60'
              }`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Live Session In Progress
                  </span>
                  <span className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    timeDetails.isCritical10 ? 'bg-red-600 text-white' : timeDetails.isWarning30 ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                  }`}>
                    {timeDetails.remainingFormatted} Left
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  {room.currentBooking.company}
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mt-1">
                  {room.currentBooking.title}
                </p>

                {/* Host & Meta Info */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block font-medium">Session Organizer</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{room.currentBooking.organizer}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block font-medium">Role / Title</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{room.currentBooking.organizerRole || 'Member'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block font-medium">Occupants</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{room.currentBooking.attendees} people</span>
                  </div>
                </div>

                {/* Progress & Timing */}
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-600 dark:text-slate-400">
                      {timeDetails.startTimeFormatted} → {timeDetails.endTimeFormatted}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {timeDetails.elapsedMinutes}m elapsed / {timeDetails.totalMinutes}m total
                    </span>
                  </div>

                  <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${
                        timeDetails.isCritical10 ? 'bg-red-500' : timeDetails.isWarning30 ? 'bg-amber-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${timeDetails.progressPercent}%` }}
                    />
                  </div>

                  {/* Late Start Notice if applicable */}
                  {timeDetails.isLateStart && (
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between">
                      <span><strong>Late Start Check-in:</strong> Activated at {timeDetails.actualStartTimeFormatted}</span>
                      <span className="font-semibold">Concludes strictly at scheduled {timeDetails.endTimeFormatted}</span>
                    </div>
                  )}
                </div>

                {/* Notes */}
                {room.currentBooking.notes && (
                  <div className="mt-4 text-xs bg-white dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-300">Tenant Notes:</strong> {room.currentBooking.notes}
                  </div>
                )}

                {/* Actions for live meeting */}
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 flex flex-wrap items-center justify-end gap-2">
                  <a
                    href={createGoogleCalendarUrl({
                      title: `${room.currentBooking.company} - ${room.currentBooking.title}`,
                      startTime: room.currentBooking.startTime,
                      endTime: room.currentBooking.endTime,
                      description: `Host: ${room.currentBooking.organizer}\nNotes: ${room.currentBooking.notes || ''}`,
                      location: `${room.name} (${room.floor})`
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-800 text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    title="Add or sync to Google Calendar"
                  >
                    <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Google Cal</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>

                  {onOpenEditModal && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenEditModal(room);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700/60 text-xs font-bold flex items-center gap-1.5"
                      title="Edit reservation or transfer to another room"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit / Transfer</span>
                    </button>
                  )}

                  <button
                    onClick={() => onNotifyRoom(room)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <Bell className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span>Send In-Room Chime</span>
                  </button>
                  <button
                    onClick={() => onExtendBooking(room.id, 15)}
                    className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 dark:text-amber-200 dark:border-amber-500/40 text-xs font-bold flex items-center gap-1.5"
                  >
                    <FastForward className="w-4 h-4" />
                    <span>Extend +15 Mins</span>
                  </button>
                  <button
                    onClick={() => {
                      onEndBooking(room.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-900 border border-red-300 dark:bg-red-500/20 dark:hover:bg-red-500/30 dark:text-red-200 dark:border-red-500/40 text-xs font-bold flex items-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Conclude Session</span>
                  </button>
                </div>
              </div>
            ) : (
              /* BOOKED BUT NOT STARTED YET (REQUIRES MANUAL START) */
              <div className="rounded-2xl p-5 border border-amber-300 bg-amber-50/40 dark:border-amber-700/60 dark:bg-amber-950/20">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Reserved Booking • Awaiting Manual Start
                  </span>
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950 dark:bg-amber-900/60 dark:text-amber-200">
                    Not Started
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  {room.currentBooking.company}
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mt-1">
                  {room.currentBooking.title}
                </p>

                {/* Scheduled details banner */}
                <div className="mt-3 p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block font-medium">Scheduled Time Window</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {timeDetails.startTimeFormatted} - {timeDetails.endTimeFormatted} ({timeDetails.durationFormatted})
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 text-[11px] sm:text-right">
                    <span>Host: <strong>{room.currentBooking.organizer}</strong></span>
                    <span className="block text-slate-500 dark:text-slate-400">{room.currentBooking.attendees} attendees expected</span>
                  </div>
                </div>

                {/* Important notice explaining manual start and fixed end policy */}
                <div className="mt-3 p-2.5 rounded-xl bg-amber-100/70 dark:bg-amber-900/30 text-amber-950 dark:text-amber-200 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <span>
                    {timeDetails.isLate 
                      ? `Client is late for scheduled ${timeDetails.startTimeFormatted} start. Once started, session will conclude strictly at scheduled ${timeDetails.endTimeFormatted} to protect the next meeting.`
                      : `Meetings do not start automatically. Click Start Meeting Now when ready. Session concludes at scheduled ${timeDetails.endTimeFormatted}.`}
                  </span>
                </div>

                {/* Action buttons */}
                <div className="mt-4 pt-3 border-t border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-end gap-2.5">
                  <a
                    href={createGoogleCalendarUrl({
                      title: `${room.currentBooking.company} - ${room.currentBooking.title}`,
                      startTime: room.currentBooking.startTime,
                      endTime: room.currentBooking.endTime,
                      description: `Host: ${room.currentBooking.organizer}\nNotes: ${room.currentBooking.notes || ''}`,
                      location: `${room.name} (${room.floor})`
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-800 text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    title="Add or sync to Google Calendar"
                  >
                    <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Google Cal</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>

                  {onOpenEditModal && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenEditModal(room);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700/60 text-xs font-bold flex items-center gap-1.5"
                      title="Edit reservation or transfer to another room"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit / Transfer</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      onEndBooking(room.id);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-300 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-red-950/40 transition flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cancel Reservation</span>
                  </button>

                  <button
                    onClick={() => {
                      if (onStartBooking) onStartBooking(room.id);
                      onClose();
                    }}
                    className="px-5 py-2 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs shadow-md shadow-lime-500/20 border border-[#b8ce35] transition flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 text-slate-950 fill-current" />
                    <span>Start Meeting Now</span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="rounded-2xl p-6 bg-lime-50/60 border border-lime-200 dark:bg-emerald-950/20 dark:border-emerald-500/20 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-lime-200/60 dark:bg-emerald-500/20 text-lime-900 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-emerald-300">Room is Vacant & Available</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                This space is completely open and ready for immediate walk-in reservations or pre-scheduled bookings.
              </p>
              <button
                onClick={() => {
                  onClose();
                  onOpenBookingModal(room);
                }}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-bold text-xs shadow-md shadow-lime-500/20 border border-[#b8ce35] transition flex items-center justify-center gap-1.5 mx-auto"
              >
                <span>Start Session</span>
              </button>
            </div>
          )}

          {/* Room Specs & Amenities */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase tracking-wider">
              Space Specifications & Amenities
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Max Capacity</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{room.capacity} Persons</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Room Type</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{room.type}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Location</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{room.floor}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {room.amenities.map((item, idx) => (
                <span 
                  key={idx}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                >
                  ✓ {item}
                </span>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
