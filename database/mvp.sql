SET search_path=public;
ALTER TABLE users ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
ALTER TABLE recordings ADD COLUMN IF NOT EXISTS sha256 text,
 ADD COLUMN IF NOT EXISTS verified_at timestamptz,
 ADD COLUMN IF NOT EXISTS saved_at timestamptz;
CREATE INDEX IF NOT EXISTS events_time ON communication_events(event_time);
CREATE TABLE IF NOT EXISTS health (
 id bigint generated always as identity primary key, checked_at timestamptz default now(),
 writable boolean, errors integer, last_saved timestamptz, last_verified timestamptz
);
INSERT INTO channels(channel_name) SELECT 'Tower 01' WHERE NOT EXISTS (SELECT FROM channels);
ALTER TABLE channels ADD COLUMN IF NOT EXISTS restricted boolean default false not null;
CREATE TABLE IF NOT EXISTS settings (id boolean primary key default true check(id),registration boolean not null default true);
INSERT INTO settings DEFAULT VALUES ON CONFLICT DO NOTHING;
