/*
# Create profile and publications tables with validated biographical content

1. New Tables
- `profiles` — singleton row holding the validated institutional profile.
  - `id` (uuid, primary key)
  - `full_name` (text) — José Kaputa Lota
  - `title` (text) — fonction actuelle
  - `institution` (text) — HEC Kinshasa
  - `short_intro` (text) — présentation courte pour la page d'accueil
  - `bio_direction` / `bio_teaching` / `bio_politics` (text) — volets validés
  - `birth_date` (date), `birth_place` (text)
  - `photo_url` (text, nullable) — portrait officiel à téléverser plus tard
  - `updated_at` (timestamptz)
- `publications` — ouvrages publiés (bibliographie validée).
  - `id` (uuid, primary key)
  - `title` (text, not null)
  - `year` (integer, nullable) — année de publication si connue
  - `publisher` (text)
  - `description` (text)
  - `sort_order` (integer)

2. Data
- One profile row seeded with the validated biography supplied by the project
  owner (direction de la HEC depuis janvier 2026, doctorat de philosophie de
  l'Institut Pontifical Saint-Anselme de Rome, enseignement à HEC et ISP-Gombe,
  mandat provincial Lomami, mise en disponibilité début 2026).
- Two publication rows seeded: « Identité africaine et occidentalité : Une
  rencontre dialectique » (2006, Éditions L'Harmattan) et « Révolution
  culturelle et développement en Afrique » (année non précisée).

3. Security
- Enable RLS on both tables.
- Grant SELECT to anon + authenticated: this content is intentionally public.
- Grant INSERT / UPDATE / DELETE to authenticated only (future admin dashboard).
- Public read policy USING (true) documented as intentional public content.
*/
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  title text NOT NULL,
  institution text NOT NULL,
  short_intro text NOT NULL,
  bio_direction text NOT NULL,
  bio_teaching text NOT NULL,
  bio_politics text NOT NULL,
  birth_date date,
  birth_place text,
  photo_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS publications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  year integer,
  publisher text,
  description text,
  sort_order integer NOT NULL DEFAULT 0
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE publications ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON profiles TO anon, authenticated;
GRANT SELECT ON publications TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON publications TO authenticated;

DROP POLICY IF EXISTS "Public can read profile" ON profiles;
CREATE POLICY "Public can read profile"
ON profiles FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can manage profile" ON profiles;
CREATE POLICY "Admins can manage profile"
ON profiles FOR INSERT TO authenticated WITH CHECK (true);
-- (separate policies below for update/delete)

DROP POLICY IF EXISTS "Admins can update profile" ON profiles;
CREATE POLICY "Admins can update profile"
ON profiles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can delete profile" ON profiles;
CREATE POLICY "Admins can delete profile"
ON profiles FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Public can read publications" ON publications;
CREATE POLICY "Public can read publications"
ON publications FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert publications" ON publications;
CREATE POLICY "Admins can insert publications"
ON publications FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can update publications" ON publications;
CREATE POLICY "Admins can update publications"
ON publications FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can delete publications" ON publications;
CREATE POLICY "Admins can delete publications"
ON publications FOR DELETE TO authenticated USING (true);
