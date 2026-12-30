create schema if not exists enigma;
create table if not exists enigma.files (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  viewer_link boolean not null default false,
  revision integer not null default 1,
  body jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists files_owner on enigma.files(owner_id);
create table if not exists enigma.members (
  file_id uuid references enigma.files on delete cascade,
  email text not null check (email = lower(email)),
  role text not null check (role in ('editor','viewer')),
  user_id text,
  invited_at timestamptz not null default now(),
  primary key (file_id,email),
  unique (file_id,user_id)
);
create index if not exists members_email on enigma.members(email);
create table if not exists enigma.presence (
  file_id uuid references enigma.files on delete cascade,
  user_id text not null,
  pointer jsonb not null,
  seen timestamptz not null default now(),
  primary key(file_id,user_id)
);

create table if not exists enigma.assist_usage (account text primary key, day date not null, calls integer not null);
create table if not exists enigma.checkpoints (file_id uuid references enigma.files on delete cascade, id uuid primary key default gen_random_uuid(), label text not null, created timestamptz not null default now(), body jsonb not null);
