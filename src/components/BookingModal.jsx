import React, { useState, useMemo } from 'react';
import { 
  X, 
  Calendar, 
  Users, 
  Briefcase, 
  UserCheck, 
  Play, 
  Clock, 
  ShieldAlert, 
  CalendarDays, 
  AlertCircle, 
  CheckCircle2, 
  Lightbulb,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { createGoogleCalendarUrl } from '../utils/calendarUtils';

export default function BookingModal({ 
  isOpen, 
  onClose, 
  rooms, 
  preselectedRoom, 
  currentTime, 
  onCreateBooking 
}) {
  if (!isOpen) return null;

  const [roomId, setRoomId] = useState(preselectedRoom ? preselectedRoom.id : rooms[0]?.id || '');
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [organizerEmail, setOrganizerEmail] = useState('');
  const [attendees, setAttendees] = useState(4);
  const [notes, setNotes] = useState('');
  const [startImmediately, setStartImmediately] = useState(false);
  const [syncGoogleCalendar, setSyncGoogleCalendar] = useState(true);

  // Standard duration: 60 minutes default (Duration field removed from UI as requested)
  const durationMinutes = 60;

  // Format today's date YYYY-MM-DD
  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date(currentTime);
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  // Next rounded 15-minute start time
  const getDefaultTimeStr = () => {
    const d = new Date(currentTime);
    const mins = d.getMinutes();
    const roundedMins = Math.ceil(mins / 15) * 15;
    d.setMinutes(roundedMins, 0, 0);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [reservationDate, setReservationDate] = useState(todayStr);
  const [startTime, setStartTime] = useState(getDefaultTimeStr());

  const selectedRoomObj = rooms.find(r => r.id === roomId);

  // Parse Date & Time into start and end Date objects
  const getScheduleTimes = () => {
    const [y, m, d] = (reservationDate || todayStr).split('-').map(Number);
    const [hh, mm] = (startTime || '09:00').split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm, 0, 0);
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
    return { start, end };
  };

  const fmtDate = (d) => d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const fmtTime = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  const isToday = (d) => {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };

  // ── Conflict Detection & Double-Booking Prevention ─────────────────────────
  const getRoomBookedSlots = (room) => {
    if (!room) return [];
    const slots = [];
    if (room.currentBooking) {
      slots.push({
        start: new Date(room.currentBooking.startTime),
        end: new Date(room.currentBooking.endTime),
        company: room.currentBooking.company,
        title: room.currentBooking.title
      });
    }
    (room.upcomingBookings || []).forEach(b => {
      slots.push({
        start: new Date(b.startTime),
        end: new Date(b.endTime),
        company: b.company,
        title: b.title
      });
    });
    return slots;
  };

  const conflictInfo = useMemo(() => {
    const { start, end } = getScheduleTimes();
    const slots = getRoomBookedSlots(selectedRoomObj);
    return slots.find(slot => start < slot.end && end > slot.start) || null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationDate, startTime, roomId, rooms]);

  // Generate intelligent alternative suggestions (later same day OR next day)
  const alternatives = useMemo(() => {
    if (!conflictInfo) return [];
    const { start: reqStart } = getScheduleTimes();
    const slots = getRoomBookedSlots(selectedRoomObj);

    const isSlotFree = (candStart, candEnd) =>
      !slots.some(s => candStart < s.end && candEnd > s.start);

    const suggestions = [];

    // 1. Later same day: after the conflicting meeting concludes
    const conflictEnd = new Date(conflictInfo.end.getTime());
    // Round conflictEnd to next clean 15-minute mark
    const extraMins = conflictEnd.getMinutes() % 15;
    if (extraMins !== 0) {
      conflictEnd.setMinutes(conflictEnd.getMinutes() + (15 - extraMins), 0, 0);
    }
    const sameDayCandidateEnd = new Date(conflictEnd.getTime() + durationMinutes * 60 * 1000);

    if (conflictEnd.toDateString() === reqStart.toDateString() && conflictEnd.getHours() < 21) {
      if (isSlotFree(conflictEnd, sameDayCandidateEnd)) {
        suggestions.push({
          date: `${conflictEnd.getFullYear()}-${pad(conflictEnd.getMonth() + 1)}-${pad(conflictEnd.getDate())}`,
          time: `${pad(conflictEnd.getHours())}:${pad(conflictEnd.getMinutes())}`,
          label: `Later Today at ${fmtTime(conflictEnd)}`,
          sublabel: `Immediately after ${conflictInfo.company}'s meeting ends`,
          isSameDay: true
        });
      }

      // Another slot 1 hour later
      const laterSlot = new Date(conflictEnd.getTime() + 60 * 60 * 1000);
      const laterSlotEnd = new Date(laterSlot.getTime() + durationMinutes * 60 * 1000);
      if (laterSlot.toDateString() === reqStart.toDateString() && laterSlot.getHours() < 22 && isSlotFree(laterSlot, laterSlotEnd)) {
        suggestions.push({
          date: `${laterSlot.getFullYear()}-${pad(laterSlot.getMonth() + 1)}-${pad(laterSlot.getDate())}`,
          time: `${pad(laterSlot.getHours())}:${pad(laterSlot.getMinutes())}`,
          label: `Later Today at ${fmtTime(laterSlot)}`,
          sublabel: `Evening available slot`,
          isSameDay: true
        });
      }
    }

    // 2. Following day suggestions: 9:00 AM, 11:00 AM, or 2:00 PM
    const nextDay = new Date(reqStart);
    nextDay.setDate(nextDay.getDate() + 1);
    
    [9, 11, 14].forEach(targetHour => {
      if (suggestions.length >= 3) return;
      const nextDaySlot = new Date(nextDay);
      nextDaySlot.setHours(targetHour, 0, 0, 0);
      const nextDaySlotEnd = new Date(nextDaySlot.getTime() + durationMinutes * 60 * 1000);
      if (isSlotFree(nextDaySlot, nextDaySlotEnd)) {
        const nextDayDateStr = `${nextDaySlot.getFullYear()}-${pad(nextDaySlot.getMonth() + 1)}-${pad(nextDaySlot.getDate())}`;
        suggestions.push({
          date: nextDayDateStr,
          time: `${pad(targetHour)}:00`,
          label: `Tomorrow at ${fmtTime(nextDaySlot)}`,
          sublabel: fmtDate(nextDaySlot),
          isSameDay: false
        });
      }
    });

    return suggestions;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conflictInfo, reservationDate, startTime, roomId, rooms]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!company || !title || !roomId || conflictInfo) return;

    const { start, end } = getScheduleTimes();

    const newBooking = {
      id: `book-${Date.now()}`,
      company,
      companyDomain: `${company.toLowerCase().replace(/\s+/g, '')}.com`,
      title,
      organizer: organizer || 'Launchpad Member',
      organizerEmail: organizerEmail || `contact@${company.toLowerCase().replace(/\s+/g, '')}.com`,
      attendees: Number(attendees) || 2,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      notes,
      extendedCount: 0,
      isStarted: startImmediately, // Default false: requires manual start unless requested!
      googleCalendarSynced: syncGoogleCalendar
    };

    // Auto-open Google Calendar event if checked
    if (syncGoogleCalendar) {
      const gCalUrl = createGoogleCalendarUrl({
        title: `${company} - ${title}`,
        startTime: start,
        endTime: end,
        description: `Host: ${organizer || 'Launchpad Member'}\nAttendees: ${attendees}\nNotes: ${notes}`,
        location: `${selectedRoomObj?.name} (${selectedRoomObj?.floor})`
      });
      window.open(gCalUrl, '_blank', 'noopener,noreferrer');
    }

    onCreateBooking(roomId, newBooking);
    onClose();
  };

  const { start: scheduledStart, end: scheduledEnd } = getScheduleTimes();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-lime-100 text-lime-900 border border-lime-300 dark:bg-emerald-500/10 dark:border-emerald-500/20 flex items-center justify-center dark:text-emerald-400">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Create Room Reservation
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reserve meeting session for Launchpad tenants & members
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          
          {/* Target Room */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Selected Meeting Room
            </label>
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 font-bold"
              required
            >
              {rooms.map(room => (
                <option key={room.id} value={room.id}>
                  {room.name} ({room.code}) - [Cap: {room.capacity}] {!room.currentBooking ? '(Available)' : '(Occupied)'}
                </option>
              ))}
            </select>
          </div>

          {/* Company & Title */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Company / Tenant Name *
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="e.g. OpenAI Labs, Figma, Stripe"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 font-medium"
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
                placeholder="e.g. Product Strategy & Demo"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 font-medium"
                required
              />
            </div>
          </div>

          {/* Organizer and Attendees */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Host / Organizer
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="e.g. Sarah Jenkins"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 font-medium"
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
                  max={selectedRoomObj?.capacity || 30}
                  value={attendees}
                  onChange={(e) => setAttendees(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 font-medium"
                />
              </div>
            </div>
          </div>

          {/* SIMPLIFIED DATE & START TIME ONLY (DURATION REMOVED AS REQUESTED) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400" />
                  Reservation Date *
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={reservationDate}
                  onChange={(e) => setReservationDate(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 cursor-pointer"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400" />
                  Start Time *
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 cursor-pointer"
                  required
                />
              </div>
            </div>

            {/* Time Slot Display Banner */}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-700/60">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  Scheduled Window
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {fmtTime(scheduledStart)} → {fmtTime(scheduledEnd)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  Date
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {isToday(scheduledStart) ? 'Today' : fmtDate(scheduledStart)}
                </span>
              </div>
            </div>
          </div>

          {/* ── DOUBLE-BOOKING CONFLICT WARNING & ALTERNATIVE SUGGESTIONS ── */}
          {conflictInfo && (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border-2 border-red-300 dark:border-red-800 space-y-3 animate-shake">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-red-900 dark:text-red-200">
                    Slot No Longer Available (Conflict Detected)
                  </h4>
                  <p className="text-xs text-red-800 dark:text-red-300 mt-0.5">
                    <strong>{selectedRoomObj?.name}</strong> is already booked on this date between{' '}
                    <span className="font-mono font-bold">
                      {fmtTime(conflictInfo.start)} – {fmtTime(conflictInfo.end)}
                    </span>{' '}
                    by <strong>{conflictInfo.company}</strong> ({conflictInfo.title}).
                  </p>
                </div>
              </div>

              {/* Suggestions Section */}
              {alternatives.length > 0 && (
                <div className="pt-2 border-t border-red-200 dark:border-red-900/60">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                    <Lightbulb className="w-4 h-4 text-amber-500 fill-amber-400" />
                    <span>Suggested Alternative Available Times:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {alternatives.map((alt, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => {
                          setReservationDate(alt.date);
                          setStartTime(alt.time);
                        }}
                        className="text-left p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/80 hover:border-lime-500 hover:bg-lime-50/50 dark:hover:bg-slate-800 transition group shadow-sm"
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-lime-700 dark:group-hover:text-lime-400">
                          {alt.label}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {alt.sublabel}
                        </div>
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 italic">
                    Click any suggested time slot to instantly apply it to your reservation.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── GOOGLE CALENDAR INTEGRATION TOGGLE ── */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                G
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Google Calendar Integration
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Automatically sync and reflect reservation on your calendar
                </span>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={syncGoogleCalendar}
                onChange={(e) => setSyncGoogleCalendar(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Admin Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Admin Notes / AV Requirements
            </label>
            <textarea
              rows="2"
              placeholder="e.g. Needs Zoom Room video setup and coffee bar access"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-lime-500 font-medium"
            />
          </div>

          {/* Fixed End Time Notice */}
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 text-xs text-amber-950 dark:text-amber-200 flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <strong className="block font-bold">Fixed End-Time Policy:</strong>
              <span>If a client books for {fmtTime(scheduledStart)} but arrives late, the meeting will still conclude strictly at {fmtTime(scheduledEnd)} because subsequent meetings are scheduled right after.</span>
            </div>
          </div>

          {/* Submit & Cancel */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!!conflictInfo}
              onClick={() => setStartImmediately(false)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                conflictInfo
                  ? 'bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500 cursor-not-allowed'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white border-slate-300 dark:border-slate-700'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Book (Manual Start Required)</span>
            </button>

            <button
              type="submit"
              disabled={!!conflictInfo}
              onClick={() => setStartImmediately(true)}
              className={`px-5 py-2.5 rounded-xl text-xs font-extrabold shadow-md transition flex items-center gap-1.5 ${
                conflictInfo
                  ? 'bg-slate-200 text-slate-400 border border-slate-300 dark:bg-slate-800 dark:border-slate-700 cursor-not-allowed'
                  : 'bg-[#d4eb52] hover:bg-[#c5db40] text-slate-950 shadow-lime-500/20 border border-[#b8ce35]'
              }`}
            >
              <Play className="w-3.5 h-3.5 text-slate-950 fill-current" />
              <span>Start Meeting Now</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
