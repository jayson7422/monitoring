import React, { useState, useEffect } from 'react';
import { 
  X, 
  Edit3, 
  ArrowRightLeft, 
  Briefcase, 
  UserCheck, 
  Users, 
  CalendarDays, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Building2, 
  Calendar,
  ExternalLink
} from 'lucide-react';
import { createGoogleCalendarUrl } from '../utils/calendarUtils';

export default function EditBookingModal({
  isOpen,
  onClose,
  room,
  rooms,
  onUpdateBooking,
  onTransferBooking
}) {
  if (!isOpen || !room || !room.currentBooking) return null;

  const currentBooking = room.currentBooking;

  // Form states
  const [company, setCompany] = useState(currentBooking.company || '');
  const [title, setTitle] = useState(currentBooking.title || '');
  const [organizer, setOrganizer] = useState(currentBooking.organizer || '');
  const [organizerEmail, setOrganizerEmail] = useState(currentBooking.organizerEmail || '');
  const [attendees, setAttendees] = useState(currentBooking.attendees || 4);
  const [notes, setNotes] = useState(currentBooking.notes || '');

  // Parse existing startTime into date and time
  const existingStart = new Date(currentBooking.startTime);
  const pad = (n) => String(n).padStart(2, '0');
  const existingDateStr = `${existingStart.getFullYear()}-${pad(existingStart.getMonth() + 1)}-${pad(existingStart.getDate())}`;
  const existingTimeStr = `${pad(existingStart.getHours())}:${pad(existingStart.getMinutes())}`;

  const [reservationDate, setReservationDate] = useState(existingDateStr);
  const [startTime, setStartTime] = useState(existingTimeStr);

  // Transfer room state
  const otherRooms = rooms.filter(r => r.id !== room.id);
  const availableOtherRooms = otherRooms.filter(r => !r.currentBooking);
  const [targetRoomId, setTargetRoomId] = useState(
    availableOtherRooms[0]?.id || otherRooms[0]?.id || ''
  );
  const [transferReason, setTransferReason] = useState('AV / Display Hardware Issue');
  const [isTransferMode, setIsTransferMode] = useState(false);

  useEffect(() => {
    if (room && room.currentBooking) {
      setCompany(room.currentBooking.company || '');
      setTitle(room.currentBooking.title || '');
      setOrganizer(room.currentBooking.organizer || '');
      setOrganizerEmail(room.currentBooking.organizerEmail || '');
      setAttendees(room.currentBooking.attendees || 4);
      setNotes(room.currentBooking.notes || '');

      const start = new Date(room.currentBooking.startTime);
      setReservationDate(`${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
      setStartTime(`${pad(start.getHours())}:${pad(start.getMinutes())}`);
    }
  }, [room]);

  const targetRoomObj = rooms.find(r => r.id === targetRoomId);

  // Calculate new start and end ISO
  const computeNewTimes = () => {
    const [y, m, d] = (reservationDate || existingDateStr).split('-').map(Number);
    const [hh, mm] = (startTime || existingTimeStr).split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm, 0, 0);
    // Standard 60-min session duration preserved
    const originalDurationMs = new Date(currentBooking.endTime).getTime() - new Date(currentBooking.startTime).getTime();
    const durationMs = originalDurationMs > 0 ? originalDurationMs : 60 * 60 * 1000;
    const end = new Date(start.getTime() + durationMs);
    return { start, end };
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const { start, end } = computeNewTimes();

    const updatedBooking = {
      ...currentBooking,
      company,
      title,
      organizer,
      organizerEmail,
      attendees: Number(attendees) || 2,
      notes,
      startTime: start.toISOString(),
      endTime: end.toISOString()
    };

    onUpdateBooking(room.id, updatedBooking);
    onClose();
  };

  const handleTransfer = () => {
    if (!targetRoomId) return;
    const { start, end } = computeNewTimes();

    const transferredBooking = {
      ...currentBooking,
      company,
      title,
      organizer,
      organizerEmail,
      attendees: Number(attendees) || 2,
      notes: notes ? `${notes} (Transferred from ${room.name}: ${transferReason})` : `Transferred from ${room.name}: ${transferReason}`,
      startTime: start.toISOString(),
      endTime: end.toISOString()
    };

    onTransferBooking(room.id, targetRoomId, transferredBooking, transferReason);
    onClose();
  };

  // Google Calendar link
  const { start, end } = computeNewTimes();
  const gCalUrl = createGoogleCalendarUrl({
    title: `${company} - ${title}`,
    startTime: start,
    endTime: end,
    description: `Host: ${organizer}\nAttendees: ${attendees}\nNotes: ${notes}`,
    location: `${room.name} (${room.floor})`
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-500/20 dark:border-amber-500/30 flex items-center justify-center dark:text-amber-400">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Edit / Reassign Reservation</span>
                <span className="text-xs px-2 py-0.5 rounded font-mono bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {room.code}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current Room: <strong className="text-slate-700 dark:text-slate-200">{room.name}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab-like selector: Edit Details vs Reassign Room */}
        <div className="px-6 pt-3 pb-0 flex border-b border-slate-200 dark:border-slate-800 gap-2">
          <button
            onClick={() => setIsTransferMode(false)}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 ${
              !isTransferMode
                ? 'border-slate-900 text-slate-900 dark:border-[#d4eb52] dark:text-[#d4eb52]'
                : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Details</span>
          </button>
          <button
            onClick={() => setIsTransferMode(true)}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 ${
              isTransferMode
                ? 'border-amber-500 text-amber-600 dark:border-amber-400 dark:text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Transfer Room (Equipment Failure Contingency)</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveEdit} className="p-6 space-y-4 overflow-y-auto">
          
          {/* Contingency Transfer Panel if in Transfer Mode */}
          {isTransferMode ? (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 space-y-3.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-950 dark:text-amber-200">
                    Contingency Room Reassignment
                  </h4>
                  <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                    Move <strong>{company}</strong> ({title}) from <strong>{room.name}</strong> to another room if equipment, AV, or air conditioning failed.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Select Destination Room *
                </label>
                <select
                  value={targetRoomId}
                  onChange={(e) => setTargetRoomId(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                >
                  {otherRooms.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.code}) - [Cap: {r.capacity}] {!r.currentBooking ? '✓ (AVAILABLE NOW)' : '(OCCUPIED)'}
                    </option>
                  ))}
                </select>
                {targetRoomObj && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Destination Capacity: {targetRoomObj.capacity} seats • {targetRoomObj.type}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Reason for Transfer
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    'AV / Display Hardware Issue',
                    'Microphone / Audio Failure',
                    'Air Conditioning / Climate Issue',
                    'Room Capacity Upgrade',
                    'Wi-Fi / Network Glitch'
                  ].map(reason => (
                    <button
                      type="button"
                      key={reason}
                      onClick={() => setTransferReason(reason)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition ${
                        transferReason === reason
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="Or enter custom reason"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleTransfer}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs shadow-md transition flex items-center gap-1.5"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>Transfer Meeting to {targetRoomObj?.name || 'Selected Room'}</span>
                </button>
              </div>
            </div>
          ) : null}

          {/* Standard Editable Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Company / Tenant Name *
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-medium focus:outline-none focus:border-lime-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Meeting Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-medium focus:outline-none focus:border-lime-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Host / Organizer
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-medium focus:outline-none focus:border-lime-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Attendee Count
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  min="1"
                  max={room.capacity || 50}
                  value={attendees}
                  onChange={(e) => setAttendees(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-medium focus:outline-none focus:border-lime-500"
                />
              </div>
            </div>
          </div>

          {/* Simplified Date & Start Time only (Duration removed as requested) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400" />
                Reservation Date
              </label>
              <input
                type="date"
                value={reservationDate}
                onChange={(e) => setReservationDate(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-lime-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400" />
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-lime-500"
                required
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Admin Notes / AV Requirements
            </label>
            <textarea
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-900 dark:text-white font-medium focus:outline-none focus:border-lime-500"
            />
          </div>

          {/* Google Calendar Link Button */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Google Calendar Sync</span>
            </span>
            <a
              href={gCalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 font-bold border border-slate-200 dark:border-slate-600 hover:underline flex items-center gap-1"
            >
              <span>Add / Sync to Google Calendar</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 font-extrabold text-xs shadow-md shadow-lime-500/20 border border-[#b8ce35] transition flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Reservation Changes</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
