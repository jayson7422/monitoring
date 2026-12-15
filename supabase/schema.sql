-- Launchpad Coworking Room Monitor - Supabase Schema
-- Run this in your Supabase Dashboard -> SQL Editor

-- 1. Rooms table (stores room metadata and each room's Google Calendar Public URL)
create table if not exists public.rooms (
  id text primary key,
  name text not null,
  short_name text not null,
  code text not null,
  floor text not null,
  zone text not null,
  capacity integer not null default 6,
  type text not null default 'Meeting Room',
  color text default '#10b981',
  google_calendar_url text not null default '',
  calendar_sync_enabled boolean not null default true,
  amenities jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.rooms add column if not exists calendar_sync_enabled boolean not null default true;

-- 2. App Settings table (stores sync preferences)
create table if not exists public.app_settings (
  id text primary key default 'default',
  auto_sync_enabled boolean not null default true,
  sync_interval_seconds integer not null default 60,
  updated_at timestamptz not null default now()
);

-- 3. Room Rental History table (automatically populated after a booking/session ends)
create table if not exists public.room_history (
  id text primary key,
  room_id text not null references public.rooms(id) on delete cascade,
  google_event_id text not null default '',
  title text not null,
  company text not null default '',
  organizer text not null default 'Calendar Host',
  attendees integer not null default 1,
  start_time timestamptz not null,
  end_time timestamptz not null,
  duration_minutes integer not null default 60,
  created_at timestamptz not null default now()
);

create index if not exists idx_room_history_room_end
  on public.room_history (room_id, end_time desc);

-- 3b. Server-Only Room Calendar Secrets table (NEVER exposed to browser/anon/authenticated roles)
-- Accessed exclusively by the backend server using SUPABASE_SERVICE_ROLE_KEY
create table if not exists public.room_calendar_secrets (
  room_id text primary key references public.rooms(id) on delete cascade,
  secret_ics_url text not null default '',
  sync_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

revoke all on table public.room_calendar_secrets from public, anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.room_calendar_secrets to service_role;
alter table public.room_calendar_secrets enable row level security;

-- 4. Grant table permissions & Enable Row Level Security (RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.rooms to authenticated;
grant select, insert, update, delete on table public.app_settings to authenticated;
grant select, insert, update, delete on table public.room_history to authenticated;

alter table public.rooms enable row level security;
alter table public.app_settings enable row level security;
alter table public.room_history enable row level security;

-- Authenticated staff can read and manage rooms
drop policy if exists "Authenticated users can read rooms" on public.rooms;
create policy "Authenticated users can read rooms"
  on public.rooms for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert rooms" on public.rooms;
create policy "Authenticated users can insert rooms"
  on public.rooms for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update rooms" on public.rooms;
create policy "Authenticated users can update rooms"
  on public.rooms for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated users can delete rooms" on public.rooms;
create policy "Authenticated users can delete rooms"
  on public.rooms for delete
  to authenticated
  using (true);

-- Authenticated staff can read and update app settings
drop policy if exists "Authenticated users can read app_settings" on public.app_settings;
create policy "Authenticated users can read app_settings"
  on public.app_settings for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert app_settings" on public.app_settings;
create policy "Authenticated users can insert app_settings"
  on public.app_settings for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update app_settings" on public.app_settings;
create policy "Authenticated users can update app_settings"
  on public.app_settings for update
  to authenticated
  using (true)
  with check (true);

-- Authenticated staff can read and record room rental history
drop policy if exists "Authenticated users can read room_history" on public.room_history;
create policy "Authenticated users can read room_history"
  on public.room_history for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert room_history" on public.room_history;
create policy "Authenticated users can insert room_history"
  on public.room_history for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can delete room_history" on public.room_history;
create policy "Authenticated users can delete room_history"
  on public.room_history for delete
  to authenticated
  using (true);

-- 4. Seed default app settings
insert into public.app_settings (id, auto_sync_enabled, sync_interval_seconds)
values ('default', true, 60)
on conflict (id) do nothing;

-- 5. Seed Launchpad meeting rooms (paste your Google Calendar Public URLs in the app)
insert into public.rooms (id, name, short_name, code, floor, zone, capacity, type, color, amenities, sort_order)
values
  ('room-lp3-astra-1', 'Astra 1 Launchpad Suite (LP3)', 'Astra 1', 'LP3-A1', 'Launchpad Suite (LP3)', 'Launchpad Suite (LP3)', 6, 'Meeting Room', '#10b981', '["6-Seat Meeting Setup","55\" Ultra HD TV","Logitech MeetUp AV","Magnetic Whiteboard","Ergonomic Task Chairs"]'::jsonb, 1),
  ('room-lp3-astra-2', 'Astra 2 Launchpad Suite (LP3)', 'Astra 2', 'LP3-A2', 'Launchpad Suite (LP3)', 'Launchpad Suite (LP3)', 10, 'Meeting Room', '#3b82f6', '["10-Seat Conference Table","4K Smart Display","Video Conferencing Bar","Glass Whiteboard","High-Speed Fiber WiFi"]'::jsonb, 2),
  ('room-lp1-rocket', 'Rocket Room Launchpad Coworking (LP1)', 'Rocket Room', 'LP1-RR', 'Launchpad Coworking (LP1)', 'Launchpad Coworking (LP1)', 8, 'Collaboration Room', '#f59e0b', '["8-Seat Collaboration Table","Ultra HD Display","Polycom 360 Mic & Cam","Glass Whiteboard","Soundproofing"]'::jsonb, 3),
  ('room-lp1-event-space', 'Coworking Event Space Launchpad Coworking (LP1)', 'Coworking Event Space', 'LP1-ES', 'Launchpad Coworking (LP1)', 'Launchpad Coworking (LP1)', 40, 'Coworking Event Space', '#10b981', '["40-Seat Modular Layout","Dual High-Lumen Projectors","Wireless Handheld & Lapel Mics","Event Stage & Presentation Area","Soundcraft Audio Mixer","Catering / Bar Counter"]'::jsonb, 4),
  ('room-lpog-mr1', 'Meeting Room 1 (MR1) LPOG (One Griffinstone)', 'Meeting Room 1 (MR1)', 'LPOG-MR1', 'LPOG (One Griffinstone)', 'LPOG (One Griffinstone)', 10, 'Executive Meeting Room', '#8b5cf6', '["65\" 4K Smart Display","Zoom Rooms Video Bar","Executive Leather Chairs","Floor-to-Ceiling Windows","Wireless Screen Share"]'::jsonb, 5),
  ('room-lpog-mr2', 'Meeting Room 2 (MR2) LPOG (One Griffinstone)', 'Meeting Room 2 (MR2)', 'LPOG-MR2', 'LPOG (One Griffinstone)', 'LPOG (One Griffinstone)', 13, 'Executive Meeting Room', '#ec4899', '["75\" Interactive Presentation Display","Polycom Studio AV","Conference Whiteboard","City Skyline View","Coffee Bar Access"]'::jsonb, 6),
  ('room-lp3-combined', 'Combined Astra 1 & 2 Launchpad Suite (LP3)', 'Combined Astra 1 & 2', 'LP3-COMB', 'Launchpad Suite (LP3)', 'Launchpad Suite (LP3)', 16, 'Combined Large Conference', '#6366f1', '["Combined 16-Seat Layout","Dual Presentation Displays","Acoustic Partition Retracted","Dual Omni Mics","Reconfigurable Tables"]'::jsonb, 7),
  ('room-lpog-combined', 'Combined Meeting Room 1 & 2 LPOG (One Griffinstone)', 'Combined Meeting Room 1 & 2', 'LPOG-COMB', 'LPOG (One Griffinstone)', 'LPOG (One Griffinstone)', 23, 'Combined Grand Conference', '#06b6d4', '["Grand 23-Cap Seminar / Board Setup","Dual 75\" 4K Screens","Wireless Lapel & Table Mics","Retractable Soundproof Partition","Panoramic City Views"]'::jsonb, 8)
on conflict (id) do nothing;
