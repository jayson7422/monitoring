import { supabase } from '../lib/supabaseClient';

/**
 * Maps a Supabase `rooms` row into the UI room object
 */
function mapDbRoomToUi(row) {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    code: row.code,
    floor: row.floor,
    zone: row.zone,
    capacity: row.capacity,
    type: row.type,
    color: row.color || '#10b981',
    googleCalendarUrl: row.google_calendar_url || '',
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    sortOrder: row.sort_order ?? 0,
    currentBooking: null,
    calendarEvents: [],
    sessionHistory: [],
    upcomingBookings: []
  };
}

/**
 * Fetches all rooms ordered by sort_order from Supabase
 */
export async function fetchRoomsFromDb() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapDbRoomToUi);
}

/**
 * Creates a new room in Supabase
 */
export async function createRoomInDb(roomInput) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const cleanName = (roomInput.name || '').trim();
  const cleanCode = (roomInput.code || '').trim().toUpperCase();
  const cleanFloor = (roomInput.floor || 'Main Floor').trim();
  const id = `room-${cleanCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

  const payload = {
    id,
    name: cleanName,
    short_name: cleanName,
    code: cleanCode,
    floor: cleanFloor,
    zone: cleanFloor,
    capacity: Number(roomInput.capacity) || 6,
    type: roomInput.type || 'Meeting Room',
    color: '#10b981',
    google_calendar_url: (roomInput.googleCalendarUrl || '').trim(),
    amenities: Array.isArray(roomInput.amenities) ? roomInput.amenities : [],
    sort_order: Number(roomInput.sortOrder) || 99
  };

  const { data, error } = await supabase
    .from('rooms')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return mapDbRoomToUi(data);
}

/**
 * Updates all editable fields of a room in Supabase
 */
export async function updateRoomInDb(roomId, updates) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const cleanName = (updates.name || '').trim();
  const cleanCode = (updates.code || '').trim().toUpperCase();
  const cleanFloor = (updates.floor || 'Main Floor').trim();

  const payload = {
    name: cleanName,
    short_name: (updates.shortName || cleanName).trim(),
    code: cleanCode,
    floor: cleanFloor,
    zone: cleanFloor,
    capacity: Number(updates.capacity) || 6,
    type: (updates.type || 'Meeting Room').trim(),
    google_calendar_url: (updates.googleCalendarUrl || '').trim(),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from('rooms')
    .update(payload)
    .eq('id', roomId)
    .select()
    .single();

  if (error) throw error;
  return mapDbRoomToUi(data);
}

/**
 * Deletes a room from Supabase
 */
export async function deleteRoomFromDb(roomId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('rooms').delete().eq('id', roomId);
  if (error) throw error;
}

/**
 * Updates google_calendar_url for each room in Supabase
 */
export async function saveRoomCalendarUrlsToDb(roomCalendarUrls) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const entries = Object.entries(roomCalendarUrls || {});
  await Promise.all(
    entries.map(async ([roomId, url]) => {
      const { error } = await supabase
        .from('rooms')
        .update({
          google_calendar_url: (url || '').trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', roomId);

      if (error) throw error;
    })
  );
}

/**
 * Fetches app_settings ('default' row) from Supabase
 */
export async function fetchAppSettingsFromDb() {
  if (!supabase) {
    return { autoSyncEnabled: true, syncIntervalSeconds: 60 };
  }

  const { data, error } = await supabase
    .from('app_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    return { autoSyncEnabled: true, syncIntervalSeconds: 60 };
  }

  return {
    autoSyncEnabled: Boolean(data.auto_sync_enabled),
    syncIntervalSeconds: Number(data.sync_interval_seconds) || 60
  };
}

/**
 * Upserts app_settings ('default' row) in Supabase
 */
export async function saveAppSettingsToDb(settings) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase
    .from('app_settings')
    .upsert({
      id: 'default',
      auto_sync_enabled: Boolean(settings.autoSyncEnabled),
      sync_interval_seconds: Number(settings.syncIntervalSeconds) || 60,
      updated_at: new Date().toISOString()
    });

  if (error) throw error;
}

/**
 * Builds a deterministic history record ID so completed calendar rentals are never duplicated
 */
export function buildHistoryId(roomId, event) {
  const evKey = event.googleEventId || event.id || event.title || 'session';
  return `${roomId}__${evKey}__${event.startTime}`;
}

/**
 * Fetches persisted rental history grouped by room_id from Supabase
 */
export async function fetchRoomHistoryFromDb() {
  if (!supabase) return {};

  const { data, error } = await supabase
    .from('room_history')
    .select('*')
    .order('end_time', { ascending: false })
    .limit(200);

  if (error) throw error;

  const grouped = {};
  for (const row of data || []) {
    if (!grouped[row.room_id]) grouped[row.room_id] = [];
    grouped[row.room_id].push({
      id: row.id,
      roomId: row.room_id,
      googleEventId: row.google_event_id || '',
      title: row.title,
      company: row.company,
      organizer: row.organizer || 'Calendar Host',
      attendees: row.attendees || 1,
      actualStart: row.start_time,
      actualEnd: row.end_time,
      durationMinutes: row.duration_minutes || 60
    });
  }
  return grouped;
}

/**
 * Records completed rentals into Supabase `room_history` (idempotent upsert)
 */
export async function recordCompletedRentalsToDb(entries) {
  if (!supabase || !entries || entries.length === 0) return;

  const rows = entries.map(entry => ({
    id: entry.id,
    room_id: entry.roomId,
    google_event_id: entry.googleEventId || '',
    title: entry.title || 'Reserved Session',
    company: entry.company || '',
    organizer: entry.organizer || 'Calendar Host',
    attendees: Number(entry.attendees) || 1,
    start_time: entry.actualStart,
    end_time: entry.actualEnd,
    duration_minutes: Number(entry.durationMinutes) || 1
  }));

  const { error } = await supabase
    .from('room_history')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });

  if (error) throw error;
}
