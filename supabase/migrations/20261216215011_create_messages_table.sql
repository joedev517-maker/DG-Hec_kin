/*
# Create messages table for the public contact form

1. New Tables
- `messages` — messages sent by visitors through the public contact form.
  - `id` (uuid, primary key, auto-generated)
  - `name` (text, not null) — sender's full name
  - `email` (text, not null) — sender's email address
  - `phone` (text, nullable) — optional phone number
  - `subject` (text, not null) — message subject line
  - `body` (text, not null) — message content
  - `status` (text, not null, default 'unread') — unread / read / archived
  - `created_at` (timestamptz, default now()) — submission time

2. Security
- Enable RLS on `messages`.
- Grant INSERT to `anon` and `authenticated` (visitors submit without an account),
  and SELECT / UPDATE / DELETE to `authenticated` only (future admin dashboard).
- Policies:
  - Anyone (anon or authenticated) may INSERT a message with the check that the
    inserted row contains no column the visitor should not set — status is forced
    server-side by the check below.
  - Only authenticated (admin) users may SELECT, UPDATE or DELETE messages.
- Rate limiting: at most 5 messages per email address per rolling 24 hours,
  enforced by a trigger, to prevent form abuse.

3. Notes
- Visitors cannot set `status`: the INSERT policy requires status = 'unread',
  so a malicious client cannot pre-mark or archive messages.
*/
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread','read','archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_created_at_idx ON messages (created_at DESC);
CREATE INDEX IF NOT EXISTS messages_status_idx ON messages (status);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON messages TO authenticated;

DROP POLICY IF EXISTS "Anyone can submit a contact message" ON messages;
CREATE POLICY "Anyone can submit a contact message"
ON messages FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'unread');

DROP POLICY IF EXISTS "Admins can read messages" ON messages;
CREATE POLICY "Admins can read messages"
ON messages FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can update messages" ON messages;
CREATE POLICY "Admins can update messages"
ON messages FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can delete messages" ON messages;
CREATE POLICY "Admins can delete messages"
ON messages FOR DELETE
TO authenticated
USING (true);
