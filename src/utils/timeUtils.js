// Helper utilities for calculating progress, remaining time, warnings, and formatting

/**
 * Calculates current status and progress of a room given the current time.
 * The countdown timer always runs strictly based on the original Google Calendar startTime and endTime.
 * If currentTime is past startTime and meetingStarted is false, the room is flagged as Client Late.
 * @param {Object} room
 * @param {Date} currentTime
 */
export function getRoomTimeDetails(room, currentTime) {
  if (!room.currentBooking) {
    return {
      status: 'available',
      statusLabel: 'Available',
      badgeColor: 'emerald',
      progressPercent: 0,
      remainingMinutes: 0,
      remainingSecondsTotal: 0,
      remainingFormatted: 'Vacant',
      durationFormatted: '',
      isWarning30: false,
      isCritical10: false,
      isOverdue: false,
      isStarted: false,
      meetingStarted: false,
      isClientLate: false,
      startTimeFormatted: '',
      endTimeFormatted: '',
    };
  }

  const meetingStarted = Boolean(room.currentBooking.meetingStarted);
  const start = new Date(room.currentBooking.startTime).getTime();
  const end = new Date(room.currentBooking.endTime).getTime();
  const current = new Date(currentTime).getTime();

  const totalDuration = end - start;
  const elapsed = current - start;
  const remaining = end - current;

  const totalMins = Math.max(15, Math.round(totalDuration / (1000 * 60)));
  const durationFormatted = totalMins >= 60
    ? `${Math.floor(totalMins / 60)}h ${totalMins % 60 > 0 ? (totalMins % 60) + 'm' : ''}`.trim()
    : `${totalMins}m`;

  // Booked timer always runs based on original Google Calendar startTime and endTime
  let progressPercent = 0;
  if (totalDuration > 0) {
    progressPercent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
  }

  const remainingSecondsTotal = Math.floor(remaining / 1000);
  const remainingMinutes = Math.floor(remainingSecondsTotal / 60);
  const elapsedMinutes = Math.max(0, Math.floor(elapsed / (1000 * 60)));

  let remainingFormatted = '';
  if (remainingSecondsTotal < 0) {
    const overdueMins = Math.abs(Math.floor(remainingSecondsTotal / 60));
    const overdueSecs = Math.abs(remainingSecondsTotal % 60);
    remainingFormatted = `+${overdueMins}m ${overdueSecs < 10 ? '0' : ''}${overdueSecs}s Over`;
  } else {
    const mins = Math.floor(remainingSecondsTotal / 60);
    const secs = remainingSecondsTotal % 60;
    remainingFormatted = `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  }

  const isClientLate = !meetingStarted && current >= start;
  const isOverdue = remainingSecondsTotal <= 0;
  const isCritical10 = remainingSecondsTotal > 0 && remainingSecondsTotal <= 10 * 60;
  const isWarning30 = remainingSecondsTotal > 10 * 60 && remainingSecondsTotal <= 30 * 60;

  let status = 'occupied';
  let statusLabel = 'In Use';
  let badgeColor = 'sky';

  if (isClientLate) {
    status = 'client-late';
    statusLabel = 'Client Late';
    badgeColor = 'red';
  } else if (isOverdue) {
    status = 'overdue';
    statusLabel = 'Overdue';
    badgeColor = 'rose';
  } else if (isCritical10) {
    status = 'critical-10';
    statusLabel = '10m Warning';
    badgeColor = 'red';
  } else if (isWarning30) {
    status = 'warning-30';
    statusLabel = '30m Warning';
    badgeColor = 'amber';
  }

  return {
    status,
    statusLabel,
    badgeColor,
    progressPercent: Math.round(progressPercent),
    remainingMinutes,
    remainingSecondsTotal,
    remainingFormatted,
    durationFormatted,
    isWarning30: !isClientLate && isWarning30,
    isCritical10: !isClientLate && isCritical10,
    isOverdue: !isClientLate && isOverdue,
    isStarted: true,
    meetingStarted,
    isClientLate,
    totalMinutes: totalMins,
    elapsedMinutes,
    startTimeFormatted: formatTimeDisplay(start),
    endTimeFormatted: formatTimeDisplay(end),
  };
}

export function formatTimeDisplay(dateOrMs) {
  if (!dateOrMs) return '';
  const d = new Date(dateOrMs);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatFullDateTime(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(date));
}
