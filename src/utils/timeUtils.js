// Helper utilities for calculating progress, remaining time, warnings, and formatting

/**
 * Calculates current status and progress of a room given the current simulated or real time
 * Meetings must be manually started (isStarted === true) to begin live session countdown and warning alerts.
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
      startTimeFormatted: '',
      endTimeFormatted: '',
    };
  }

  const isStarted = Boolean(room.currentBooking.isStarted);
  const start = new Date(room.currentBooking.startTime).getTime();
  const end = new Date(room.currentBooking.endTime).getTime();
  const current = new Date(currentTime).getTime();

  const totalDuration = end - start;
  const elapsed = current - start;
  const remaining = end - current;

  // Total scheduled duration formatted
  const totalMins = Math.max(15, Math.round(totalDuration / (1000 * 60)));
  const durationFormatted = totalMins >= 60 
    ? `${Math.floor(totalMins / 60)}h ${totalMins % 60 > 0 ? (totalMins % 60) + 'm' : ''}`.trim()
    : `${totalMins}m`;

  // IF MEETING IS BOOKED BUT NOT MANUALLY STARTED YET:
  // It does NOT start automatically and does NOT trigger warning countdowns
  if (!isStarted) {
    const isLate = current > start;
    const remainingToScheduledEnd = Math.max(0, Math.round(remaining / (1000 * 60)));
    return {
      status: 'booked-pending',
      statusLabel: isLate ? 'Awaiting Check-in (Late)' : 'Booked (Not Started)',
      badgeColor: 'amber',
      progressPercent: 0,
      remainingMinutes: remainingToScheduledEnd,
      remainingSecondsTotal: Math.max(0, Math.floor(remaining / 1000)),
      remainingFormatted: isLate ? `${remainingToScheduledEnd}m left in slot` : 'Awaiting Start',
      durationFormatted,
      isWarning30: false,
      isCritical10: false,
      isOverdue: false,
      isStarted: false,
      isLate,
      totalMinutes: totalMins,
      elapsedMinutes: 0,
      startTimeFormatted: formatTimeDisplay(start),
      endTimeFormatted: formatTimeDisplay(end),
    };
  }

  // ACTIVE LIVE SESSION: Calculate countdown and warnings
  let progressPercent = 0;
  if (totalDuration > 0) {
    progressPercent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
  }

  const remainingSecondsTotal = Math.floor(remaining / 1000);
  const remainingMinutes = Math.floor(remainingSecondsTotal / 60);
  const elapsedMinutes = Math.max(0, Math.floor(elapsed / (1000 * 60)));

  // Formatted remaining string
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

  // Warning determinations (only apply to manually started meetings)
  const isOverdue = remainingSecondsTotal <= 0;
  const isCritical10 = remainingMinutes < 10 && remainingSecondsTotal > 0;
  const isWarning30 = remainingMinutes < 30 && remainingMinutes >= 10 && remainingSecondsTotal > 0;

  let status = 'occupied';
  let statusLabel = 'In Use';
  let badgeColor = 'sky';

  if (isOverdue) {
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
    isWarning30,
    isCritical10,
    isOverdue,
    isStarted: true,
    totalMinutes: totalMins,
    elapsedMinutes,
    startTimeFormatted: formatTimeDisplay(start),
    endTimeFormatted: formatTimeDisplay(end),
    actualStartTimeFormatted: room.currentBooking.actualStartTime ? formatTimeDisplay(room.currentBooking.actualStartTime) : '',
    isLateStart: Boolean(room.currentBooking.actualStartTime && new Date(room.currentBooking.actualStartTime).getTime() > start + 60 * 1000),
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
