-- ---------------------------------------------------------------------------
-- Floor Plan Management System — Supabase (Cloud) schema
--
-- Run this file once in the Supabase SQL Editor
-- (Dashboard → SQL Editor → New query → paste → Run).
--
-- Hierarchy: projects → floors → rooms → furniture / equipment
-- Deletes cascade downwards (deleting a project removes its floors, rooms,
-- furniture and equipment).
--
-- NOTE: the app talks to this database ONLY through the n8n webhook, using
-- the service_role key stored in n8n. No RLS policies are required because
-- the anon/public key is never used.
-- ---------------------------------------------------------------------------

drop table if exists equipment cascade;
drop table if exists furniture cascade;
drop table if exists rooms cascade;
drop table if exists floors cascade;
drop table if exists projects cascade;

-- 1. Projects -------------------------------------------------------------

create table projects (
  id           uuid primary key default gen_random_uuid(),
  project_name text not null,
  building_name text,
  location     text,
  description  text,
  status       text not null default 'Planning'
               check (status in ('Planning', 'In Progress', 'Completed', 'On Hold')),
  created_at   timestamptz not null default now()
);

-- 2. Floors ---------------------------------------------------------------

create table floors (
  id               uuid primary key default gen_random_uuid(),
  project_id       uuid not null references projects (id) on delete cascade,
  floor_name       text not null,
  floor_number     integer not null,
  floor_description text,
  total_area       numeric(10, 2),
  created_at       timestamptz not null default now()
);

create index floors_project_id_idx on floors (project_id);

-- 3. Rooms ----------------------------------------------------------------

create table rooms (
  id             uuid primary key default gen_random_uuid(),
  floor_id       uuid not null references floors (id) on delete cascade,
  room_name      text not null,
  room_type      text not null default 'Other'
                 check (room_type in (
                   'Living Room', 'Bedroom', 'Kitchen', 'Bathroom',
                   'Dining Room', 'Office', 'Hallway', 'Storage',
                   'Meeting Room', 'Reception', 'Server Room', 'Other'
                 )),
  room_area      numeric(10, 2),
  length         numeric(10, 2),
  width          numeric(10, 2),
  description    text,
  -- Floor-plan viewer layout (metres, origin = top-left of the plan)
  layout_x       numeric(10, 2) not null default 0,
  layout_y       numeric(10, 2) not null default 0,
  layout_width   numeric(10, 2) not null default 0,
  layout_height  numeric(10, 2) not null default 0,
  created_at     timestamptz not null default now()
);

create index rooms_floor_id_idx on rooms (floor_id);

-- 4. Furniture ------------------------------------------------------------

create table furniture (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references rooms (id) on delete cascade,
  furniture_name text not null,
  furniture_type text,
  quantity       integer not null default 1 check (quantity >= 1),
  description    text,
  created_at     timestamptz not null default now()
);

create index furniture_room_id_idx on furniture (room_id);

-- 5. Equipment ------------------------------------------------------------

create table equipment (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references rooms (id) on delete cascade,
  equipment_name text not null,
  equipment_type text,
  quantity       integer not null default 1 check (quantity >= 1),
  condition      text not null default 'New'
                 check (condition in ('New', 'Good', 'Fair', 'Poor', 'Needs Repair')),
  created_at     timestamptz not null default now()
);

create index equipment_room_id_idx on equipment (room_id);
