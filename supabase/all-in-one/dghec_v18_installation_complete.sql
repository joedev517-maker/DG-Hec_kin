-- ============================================================================
-- DGHEC V18 — INSTALLATION COMPLÈTE (script unique)
-- À coller dans Supabase > SQL Editor > New query, puis « Run », UNE SEULE FOIS,
-- sur un projet Supabase neuf ou déjà partiellement installé. Regroupe les 8 migrations dans l'ordre.
-- Peut être relancé sans danger (idempotent) : les éléments existants sont recréés, aucune donnée n'est supprimée.
-- ============================================================================

-- ───────── 20261216215011_create_messages_table.sql ─────────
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


-- ───────── 20261216215020_messages_rate_limit.sql ─────────
/*
# Rate-limit contact form submissions

1. Purpose
- Prevent abuse of the public contact form: at most 5 messages per sender
  email address per rolling 24-hour window.

2. Changes
- New function `check_message_rate_limit()` (plpgsql, trigger function).
- New trigger `messages_rate_limit_trigger` on `messages` BEFORE INSERT.

3. Security
- Function is SECURITY DEFINER so the count query sees all rows regardless of
  the inserting role's RLS.
- EXECUTE is revoked from PUBLIC and anon; the trigger fires server-side only,
  so no direct EXECUTE grant is needed by any role.
- A failed check raises a plain, understandable error shown to the visitor.
*/
CREATE OR REPLACE FUNCTION check_message_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM messages
  WHERE email = NEW.email
    AND created_at > now() - interval '24 hours';

  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'Limite d''envoi atteinte : 5 messages maximum par 24 heures.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_rate_limit_trigger ON messages;
CREATE TRIGGER messages_rate_limit_trigger
BEFORE INSERT ON messages
FOR EACH ROW EXECUTE FUNCTION check_message_rate_limit();

REVOKE EXECUTE ON FUNCTION check_message_rate_limit() FROM PUBLIC, anon;


-- ───────── 20261216222115_create_profile_and_publications.sql ─────────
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


-- ───────── 20261217000000_admin_only_policies.sql ─────────
-- Les écritures et la lecture des messages sont réservées aux comptes listés dans admins.
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;

do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname='public'
    and tablename in ('messages','profiles','publications') and cmd <> 'INSERT' and policyname not like 'Public%'
    or schemaname='public' and tablename in ('profiles','publications') and cmd='INSERT'
  loop execute format('drop policy %I on public.%I', p.policyname, p.tablename); end loop;
end $$;

create policy admin_read on public.messages for select to authenticated using (public.is_admin());
create policy admin_update on public.messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_delete on public.messages for delete to authenticated using (public.is_admin());
create policy admin_write on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_write on public.publications for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke insert, update, delete, truncate on public.profiles, public.publications from anon;
revoke insert, update, delete, truncate on public.messages from anon;
revoke insert on public.messages from authenticated;
grant insert (name, email, phone, subject, body, status) on public.messages to anon, authenticated;

alter table public.messages drop constraint if exists messages_lengths;
alter table public.messages add constraint messages_lengths check (
  char_length(name) between 2 and 120 and char_length(email) <= 200 and coalesce(char_length(phone),0) <= 30
  and char_length(subject) between 3 and 200 and char_length(body) between 20 and 5000) not valid;

create or replace function public.check_message_rate_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.email := lower(trim(new.email));
  if (select count(*) from messages where lower(email) = new.email and created_at > now() - interval '24 hours') >= 5
     or (select count(*) from messages where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Limite d''envoi atteinte. Veuillez réessayer plus tard.';
  end if;
  return new;
end $$;


-- ───────── 20261218000000_content_modules_and_hardening.sql ─────────
/*
# DGHEC v15 — modules de contenu institutionnels + durcissement du formulaire de contact

Migration ADDITIVE : aucune migration existante n'est modifiée, aucune donnée n'est supprimée.
Retour arrière documenté : supabase/rollbacks/20261218000000_content_modules_and_hardening_down.sql

1. Nouvelles tables (aucun doublon avec `profiles` — biographie — ni `publications`) :
   news_items, achievements, events, speeches, gallery_items, career_entries.
   Chaque contenu porte : titre, description (summary / caption), image (+ texte alternatif), date,
   statut de publication (draft | published | archived), created_at, updated_at.
2. Sécurité (RLS) : le public ne lit QUE les lignes `published` ; seuls les comptes de `public.admins`
   (via `public.is_admin()`) peuvent lire les brouillons et écrire. `anon` n'a aucun droit d'écriture.
3. `profiles` et `publications` : ajout de colonnes de suivi (status, created_at, updated_at) avec valeurs par défaut.
   Les lignes existantes restent publiées.
4. `messages` : la limite d'envoi est reprise dans une fonction qui prend un verrou transactionnel
   (pg_advisory_xact_lock) : deux soumissions simultanées ne peuvent plus passer toutes les deux
   sous le plafond. Ajout d'un contrôle de format d'e-mail (NOT VALID : n'affecte que les nouvelles lignes).
Aucune donnée fictive n'est insérée.
*/

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ───────────── news_items ─────────────
create table if not exists public.news_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  summary text,
  body text,
  category text,
  image_url text,
  image_alt text,
  published_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_items_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  constraint news_items_image_url_format check (image_url is null or image_url ~ '^(https://|/)'),
  constraint news_items_title_len check (char_length(title) between 1 and 300)
);
create unique index if not exists news_items_slug_key on public.news_items (slug);
create index if not exists news_items_status_idx on public.news_items (status);
drop trigger if exists news_items_set_updated_at on public.news_items;
create trigger news_items_set_updated_at before update on public.news_items
  for each row execute function public.set_updated_at();

alter table public.news_items enable row level security;
revoke all on public.news_items from anon, authenticated;
grant select on public.news_items to anon, authenticated;
grant insert, update, delete on public.news_items to authenticated;

drop policy if exists public_read_published on public.news_items;
create policy public_read_published on public.news_items
  for select to anon, authenticated using (status = 'published');
drop policy if exists admin_all on public.news_items;
create policy admin_all on public.news_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────── achievements ─────────────
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  summary text,
  body text,
  image_url text,
  image_alt text,
  achieved_on date,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint achievements_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  constraint achievements_image_url_format check (image_url is null or image_url ~ '^(https://|/)'),
  constraint achievements_title_len check (char_length(title) between 1 and 300)
);
create unique index if not exists achievements_slug_key on public.achievements (slug);
create index if not exists achievements_status_idx on public.achievements (status);
drop trigger if exists achievements_set_updated_at on public.achievements;
create trigger achievements_set_updated_at before update on public.achievements
  for each row execute function public.set_updated_at();

alter table public.achievements enable row level security;
revoke all on public.achievements from anon, authenticated;
grant select on public.achievements to anon, authenticated;
grant insert, update, delete on public.achievements to authenticated;

drop policy if exists public_read_published on public.achievements;
create policy public_read_published on public.achievements
  for select to anon, authenticated using (status = 'published');
drop policy if exists admin_all on public.achievements;
create policy admin_all on public.achievements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────── events ─────────────
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  summary text,
  body text,
  location text,
  image_url text,
  image_alt text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  constraint events_image_url_format check (image_url is null or image_url ~ '^(https://|/)'),
  constraint events_title_len check (char_length(title) between 1 and 300)
);
create unique index if not exists events_slug_key on public.events (slug);
create index if not exists events_status_idx on public.events (status);
drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at before update on public.events
  for each row execute function public.set_updated_at();

alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;

drop policy if exists public_read_published on public.events;
create policy public_read_published on public.events
  for select to anon, authenticated using (status = 'published');
drop policy if exists admin_all on public.events;
create policy admin_all on public.events
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────── speeches ─────────────
create table if not exists public.speeches (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  summary text,
  body text,
  venue text,
  image_url text,
  image_alt text,
  document_url text,
  delivered_on date,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint speeches_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  constraint speeches_image_url_format check (image_url is null or image_url ~ '^(https://|/)'),
  constraint speeches_title_len check (char_length(title) between 1 and 300)
);
create unique index if not exists speeches_slug_key on public.speeches (slug);
create index if not exists speeches_status_idx on public.speeches (status);
drop trigger if exists speeches_set_updated_at on public.speeches;
create trigger speeches_set_updated_at before update on public.speeches
  for each row execute function public.set_updated_at();

alter table public.speeches enable row level security;
revoke all on public.speeches from anon, authenticated;
grant select on public.speeches to anon, authenticated;
grant insert, update, delete on public.speeches to authenticated;

drop policy if exists public_read_published on public.speeches;
create policy public_read_published on public.speeches
  for select to anon, authenticated using (status = 'published');
drop policy if exists admin_all on public.speeches;
create policy admin_all on public.speeches
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────── gallery_items ─────────────
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text,
  image_url text not null,
  image_alt text,
  taken_on date,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gallery_items_image_url_format check (image_url is null or image_url ~ '^(https://|/)'),
  constraint gallery_items_title_len check (char_length(title) between 1 and 300)
);
create index if not exists gallery_items_status_idx on public.gallery_items (status);
drop trigger if exists gallery_items_set_updated_at on public.gallery_items;
create trigger gallery_items_set_updated_at before update on public.gallery_items
  for each row execute function public.set_updated_at();

alter table public.gallery_items enable row level security;
revoke all on public.gallery_items from anon, authenticated;
grant select on public.gallery_items to anon, authenticated;
grant insert, update, delete on public.gallery_items to authenticated;

drop policy if exists public_read_published on public.gallery_items;
create policy public_read_published on public.gallery_items
  for select to anon, authenticated using (status = 'published');
drop policy if exists admin_all on public.gallery_items;
create policy admin_all on public.gallery_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────── career_entries ─────────────
create table if not exists public.career_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('academique','professionnel')),
  title text not null,
  organization text,
  description text,
  image_url text,
  image_alt text,
  start_year integer,
  end_year integer,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint career_entries_image_url_format check (image_url is null or image_url ~ '^(https://|/)'),
  constraint career_entries_title_len check (char_length(title) between 1 and 300)
);
create index if not exists career_entries_status_idx on public.career_entries (status);
drop trigger if exists career_entries_set_updated_at on public.career_entries;
create trigger career_entries_set_updated_at before update on public.career_entries
  for each row execute function public.set_updated_at();

alter table public.career_entries enable row level security;
revoke all on public.career_entries from anon, authenticated;
grant select on public.career_entries to anon, authenticated;
grant insert, update, delete on public.career_entries to authenticated;

drop policy if exists public_read_published on public.career_entries;
create policy public_read_published on public.career_entries
  for select to anon, authenticated using (status = 'published');
drop policy if exists admin_all on public.career_entries;
create policy admin_all on public.career_entries
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────── profiles / publications : suivi additif ─────────────
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.publications add column if not exists status text not null default 'published'
  check (status in ('draft','published','archived'));
alter table public.publications add column if not exists created_at timestamptz not null default now();
alter table public.publications add column if not exists updated_at timestamptz not null default now();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists publications_set_updated_at on public.publications;
create trigger publications_set_updated_at before update on public.publications
  for each row execute function public.set_updated_at();

-- Le public ne voit que les publications publiées ; les admins voient tout (policy admin_write existante).
drop policy if exists "Public can read publications" on public.publications;
drop policy if exists public_read_published on public.publications;
create policy public_read_published on public.publications
  for select to anon, authenticated using (status = 'published');

-- ───────────── messages : limite d'envoi robuste aux requêtes simultanées ─────────────
create or replace function public.check_message_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Verrou transactionnel : sérialise les insertions, donc les décomptes ci-dessous sont fiables.
  perform pg_advisory_xact_lock(hashtext('dghec.messages.rate_limit'));
  new.created_at := now();
  new.email := lower(trim(new.email));
  if (select count(*) from public.messages where lower(email) = new.email and created_at > now() - interval '24 hours') >= 5
     or (select count(*) from public.messages where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Limite d''envoi atteinte. Veuillez réessayer plus tard.';
  end if;
  return new;
end $$;

alter table public.messages drop constraint if exists messages_email_format;
alter table public.messages drop constraint if exists messages_email_format;
alter table public.messages add constraint messages_email_format
  check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') not valid;


-- ───────── 20261219000000_admin_storage.sql ─────────
/*
# DGHEC v16 — stockage des médias pour l'interface d'administration

Migration ADDITIVE. Retour arrière : supabase/rollbacks/20261219000000_admin_storage_down.sql

- Bucket public « content » (images et PDF des contenus). Lecture publique par URL ; limite 10 Mo ;
  types autorisés : JPEG, PNG, WebP, PDF (le serveur revérifie en plus la signature des fichiers).
- Politiques sur storage.objects : seuls les comptes de public.admins peuvent déposer, modifier,
  supprimer ou lister des fichiers de ce bucket. anon n'a aucun droit d'écriture.
*/
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content', 'content', true, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists content_admin_select on storage.objects;
create policy content_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'content' and public.is_admin());
drop policy if exists content_admin_insert on storage.objects;
create policy content_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'content' and public.is_admin());
drop policy if exists content_admin_update on storage.objects;
create policy content_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'content' and public.is_admin()) with check (bucket_id = 'content' and public.is_admin());
drop policy if exists content_admin_delete on storage.objects;
create policy content_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'content' and public.is_admin());


-- ───────── 20261220000000_v17_roles_audit_media.sql ─────────
/*
# DGHEC v17 — rôles d'administration, journal d'audit, médias privés, catégorie de galerie

Migration ADDITIVE : aucune migration existante n'est modifiée ni supprimée, aucune donnée n'est effacée.
Retour arrière : supabase/rollbacks/20261220000000_v17_roles_audit_media_down.sql

1. Rôles (public.admins.role) : super_admin, administrateur (admin), éditeur (editor), validateur (validator).
   - Les comptes déjà présents dans `admins` au moment de cette migration deviennent super_admin (une seule fois).
   - Tout NOUVEAU compte ajouté sans préciser de rôle reçoit « editor » (moindre privilège).
2. Politiques RLS par rôle + déclencheur de contrôle champ par champ (le validateur ne peut changer QUE le statut ;
   l'éditeur ne peut travailler QUE sur des brouillons et ne peut ni publier ni supprimer).
3. Journal d'audit (admin_audit_log), alimenté par des déclencheurs : personne ne peut l'écrire ou le modifier à la main.
4. Gestion de l'équipe (super_admin uniquement) via fonctions SQL : list_admins, add_admin_by_email, set_admin_role, remove_admin.
5. Bucket PRIVÉ « documents » (PDF) : un PDF n'est lisible par le public que si un discours PUBLIÉ le référence.
6. gallery_items.category (catégorie affichée sur le site public).
Aucune donnée fictive n'est insérée.
*/

-- ───────────── 1. Rôles ─────────────
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'admins' and column_name = 'role') then
    alter table public.admins add column role text not null default 'editor';
    -- Les administrateurs existants ont été créés volontairement par le propriétaire du projet : ils deviennent super_admin.
    update public.admins set role = 'super_admin';
  end if;
  if not exists (select 1 from pg_constraint where conname = 'admins_role_check') then
    alter table public.admins add constraint admins_role_check check (role in ('super_admin', 'admin', 'editor', 'validator'));
  end if;
end $$;

create or replace function public.admin_role() returns text
language sql stable security definer set search_path = public
as $$ select role from public.admins where user_id = auth.uid() $$;

create or replace function public.has_admin_role(roles text[]) returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.admin_role() = any (roles), false) $$;

revoke all on function public.admin_role() from public, anon;
revoke all on function public.has_admin_role(text[]) from public, anon;
grant execute on function public.admin_role() to authenticated;
grant execute on function public.has_admin_role(text[]) to authenticated;

-- ───────────── 2. Politiques RLS par rôle (tables de contenu) ─────────────
do $$
declare t text;
begin
  foreach t in array array['news_items', 'achievements', 'events', 'speeches', 'gallery_items', 'career_entries', 'publications']
  loop
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('drop policy if exists admin_write on public.%I', t);
    execute format('drop policy if exists admin_read on public.%I', t);
    execute format('drop policy if exists admin_insert on public.%I', t);
    execute format('drop policy if exists admin_update on public.%I', t);
    execute format('drop policy if exists admin_delete on public.%I', t);

    -- Lecture (brouillons compris) : tout compte administrateur, quel que soit son rôle.
    execute format('create policy admin_read on public.%I for select to authenticated using (public.is_admin())', t);
    -- Création : super_admin / admin ; l'éditeur uniquement en brouillon.
    execute format($f$create policy admin_insert on public.%I for insert to authenticated with check (
      public.has_admin_role(array['super_admin','admin']) or (public.has_admin_role(array['editor']) and status = 'draft'))$f$, t);
    -- Modification : super_admin / admin ; validateur (statut seulement, voir déclencheur) ; éditeur sur brouillons.
    execute format($f$create policy admin_update on public.%I for update to authenticated
      using (public.has_admin_role(array['super_admin','admin','validator']) or (public.has_admin_role(array['editor']) and status = 'draft'))
      with check (public.has_admin_role(array['super_admin','admin','validator']) or (public.has_admin_role(array['editor']) and status = 'draft'))$f$, t);
    -- Suppression : super_admin / admin uniquement.
    execute format($f$create policy admin_delete on public.%I for delete to authenticated using (public.has_admin_role(array['super_admin','admin']))$f$, t);
  end loop;
end $$;

-- Biographie : écriture réservée à super_admin / admin (suppression : super_admin).
drop policy if exists admin_write on public.profiles;
drop policy if exists admin_read on public.profiles;
drop policy if exists admin_insert on public.profiles;
drop policy if exists admin_update on public.profiles;
drop policy if exists admin_delete on public.profiles;
create policy admin_read on public.profiles for select to authenticated using (public.is_admin());
create policy admin_insert on public.profiles for insert to authenticated with check (public.has_admin_role(array['super_admin', 'admin']));
create policy admin_update on public.profiles for update to authenticated
  using (public.has_admin_role(array['super_admin', 'admin'])) with check (public.has_admin_role(array['super_admin', 'admin']));
create policy admin_delete on public.profiles for delete to authenticated using (public.has_admin_role(array['super_admin']));

-- Messages de contact : lecture / traitement réservés à super_admin / admin.
drop policy if exists admin_read on public.messages;
drop policy if exists admin_update on public.messages;
drop policy if exists admin_delete on public.messages;
create policy admin_read on public.messages for select to authenticated using (public.has_admin_role(array['super_admin', 'admin']));
create policy admin_update on public.messages for update to authenticated
  using (public.has_admin_role(array['super_admin', 'admin'])) with check (public.has_admin_role(array['super_admin', 'admin']));
create policy admin_delete on public.messages for delete to authenticated using (public.has_admin_role(array['super_admin', 'admin']));

-- Contrôle champ par champ (en plus de la RLS, qui ne sait pas comparer ancienne et nouvelle valeur).
create or replace function public.enforce_admin_role_rules() returns trigger
language plpgsql set search_path = public
as $$
declare r text := public.admin_role();
begin
  if auth.uid() is null or r is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if r = 'editor' and new.status is distinct from 'draft' then
      raise exception 'Un éditeur ne peut créer que des brouillons.' using errcode = '42501';
    end if;
  elsif tg_op = 'UPDATE' then
    if r = 'validator' then
      if (to_jsonb(new) - 'status' - 'published_at' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'published_at' - 'updated_at') then
        raise exception 'Un validateur ne peut modifier que le statut de publication.' using errcode = '42501';
      end if;
    elsif r = 'editor' then
      if new.status is distinct from 'draft' or old.status is distinct from 'draft' then
        raise exception 'Un éditeur ne peut modifier que des brouillons et ne peut pas publier.' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['news_items', 'achievements', 'events', 'speeches', 'gallery_items', 'career_entries', 'publications']
  loop
    execute format('drop trigger if exists zz_enforce_admin_role_rules on public.%I', t);
    execute format('create trigger zz_enforce_admin_role_rules before insert or update on public.%I for each row execute function public.enforce_admin_role_rules()', t);
  end loop;
end $$;

-- ───────────── 3. Journal d'audit ─────────────
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_email text,
  actor_role text,
  action text not null,
  resource text,
  record_id text,
  summary text,
  details jsonb
);
create index if not exists admin_audit_log_at_idx on public.admin_audit_log (at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
drop policy if exists audit_read on public.admin_audit_log;
create policy audit_read on public.admin_audit_log for select to authenticated using (public.has_admin_role(array['super_admin', 'admin']));

create or replace function public.log_admin_change() returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  r text := public.admin_role();
  cur jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  prev jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
begin
  if auth.uid() is null or r is null then
    return null;
  end if;
  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, resource, record_id, summary, details)
  values (
    auth.uid(), auth.jwt() ->> 'email', r, lower(tg_op), tg_table_name,
    coalesce(cur ->> 'id', cur ->> 'user_id'),
    left(coalesce(cur ->> 'title', cur ->> 'full_name', cur ->> 'subject', cur ->> 'role', ''), 200),
    jsonb_strip_nulls(jsonb_build_object('from_status', prev ->> 'status', 'to_status', case when tg_op = 'DELETE' then null else cur ->> 'status' end,
                                         'from_role', prev ->> 'role', 'to_role', case when tg_op = 'DELETE' then null else cur ->> 'role' end))
  );
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['news_items', 'achievements', 'events', 'speeches', 'gallery_items', 'career_entries', 'publications', 'profiles', 'admins']
  loop
    execute format('drop trigger if exists zz_log_admin_change on public.%I', t);
    execute format('create trigger zz_log_admin_change after insert or update or delete on public.%I for each row execute function public.log_admin_change()', t);
  end loop;
  -- Messages : seules les actions des administrateurs (lecture/archivage/suppression) sont journalisées, pas les envois publics.
  drop trigger if exists zz_log_admin_change on public.messages;
  create trigger zz_log_admin_change after update or delete on public.messages for each row execute function public.log_admin_change();
end $$;

-- Événements de session (connexion, déconnexion, changement de mot de passe) : liste blanche stricte.
create or replace function public.log_admin_event(p_action text) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() or p_action not in ('login', 'logout', 'password_changed') then
    return;
  end if;
  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, resource)
  values (auth.uid(), auth.jwt() ->> 'email', public.admin_role(), p_action, 'session');
end $$;
revoke all on function public.log_admin_event(text) from public, anon;
grant execute on function public.log_admin_event(text) to authenticated;

-- ───────────── 4. Gestion de l'équipe (super_admin uniquement) ─────────────
create or replace function public.list_admins() returns table (user_id uuid, email text, role text, last_sign_in_at timestamptz)
language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_admin_role(array['super_admin']) then
    raise exception 'Accès non autorisé.' using errcode = '42501';
  end if;
  return query select a.user_id, u.email::text, a.role, u.last_sign_in_at
    from public.admins a join auth.users u on u.id = a.user_id order by a.role, u.email;
end $$;

create or replace function public.add_admin_by_email(p_email text, p_role text) returns void
language plpgsql security definer set search_path = public
as $$
declare uid uuid;
begin
  if not public.has_admin_role(array['super_admin']) then
    raise exception 'Accès non autorisé.' using errcode = '42501';
  end if;
  if p_role not in ('super_admin', 'admin', 'editor', 'validator') then
    raise exception 'Rôle invalide.' using errcode = '22023';
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then
    raise exception 'Aucun compte avec cette adresse : invitez d''abord la personne depuis Supabase (Authentication > Users > Invite).' using errcode = 'P0002';
  end if;
  insert into public.admins (user_id, role) values (uid, p_role)
  on conflict (user_id) do update set role = excluded.role;
end $$;

create or replace function public.set_admin_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_admin_role(array['super_admin']) then
    raise exception 'Accès non autorisé.' using errcode = '42501';
  end if;
  if p_role not in ('super_admin', 'admin', 'editor', 'validator') then
    raise exception 'Rôle invalide.' using errcode = '22023';
  end if;
  if p_role <> 'super_admin' and (select role from public.admins where user_id = p_user) = 'super_admin'
     and (select count(*) from public.admins where role = 'super_admin') <= 1 then
    raise exception 'Impossible de retirer le dernier super administrateur.' using errcode = 'P0001';
  end if;
  update public.admins set role = p_role where user_id = p_user;
end $$;

create or replace function public.remove_admin(p_user uuid) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_admin_role(array['super_admin']) then
    raise exception 'Accès non autorisé.' using errcode = '42501';
  end if;
  if (select role from public.admins where user_id = p_user) = 'super_admin'
     and (select count(*) from public.admins where role = 'super_admin') <= 1 then
    raise exception 'Impossible de retirer le dernier super administrateur.' using errcode = 'P0001';
  end if;
  delete from public.admins where user_id = p_user;
end $$;

revoke all on function public.list_admins() from public, anon;
revoke all on function public.add_admin_by_email(text, text) from public, anon;
revoke all on function public.set_admin_role(uuid, text) from public, anon;
revoke all on function public.remove_admin(uuid) from public, anon;
grant execute on function public.list_admins() to authenticated;
grant execute on function public.add_admin_by_email(text, text) to authenticated;
grant execute on function public.set_admin_role(uuid, text) to authenticated;
grant execute on function public.remove_admin(uuid) to authenticated;

-- ───────────── 5. Médias : bucket public « content » (images) et bucket PRIVÉ « documents » (PDF) ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Bucket « content » : dépôt réservé super_admin / admin / éditeur ; modification et suppression : super_admin / admin.
drop policy if exists content_admin_insert on storage.objects;
create policy content_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'content' and public.has_admin_role(array['super_admin', 'admin', 'editor']));
drop policy if exists content_admin_update on storage.objects;
create policy content_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'content' and public.has_admin_role(array['super_admin', 'admin']))
  with check (bucket_id = 'content' and public.has_admin_role(array['super_admin', 'admin']));
drop policy if exists content_admin_delete on storage.objects;
create policy content_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'content' and public.has_admin_role(array['super_admin', 'admin']));

drop policy if exists documents_admin_select on storage.objects;
create policy documents_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_admin());
drop policy if exists documents_admin_insert on storage.objects;
create policy documents_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.has_admin_role(array['super_admin', 'admin', 'editor']));
drop policy if exists documents_admin_update on storage.objects;
create policy documents_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'documents' and public.has_admin_role(array['super_admin', 'admin']))
  with check (bucket_id = 'documents' and public.has_admin_role(array['super_admin', 'admin']));
drop policy if exists documents_admin_delete on storage.objects;
create policy documents_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.has_admin_role(array['super_admin', 'admin']));
-- Lecture publique : uniquement si un discours PUBLIÉ référence ce fichier (le brouillon reste invisible, même par URL directe).
drop policy if exists documents_public_read on storage.objects;
create policy documents_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'documents' and exists (
    select 1 from public.speeches s where s.status = 'published' and s.document_url = '/api/documents/' || storage.objects.name));

-- ───────────── 6. Galerie : catégorie ─────────────
alter table public.gallery_items add column if not exists category text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'gallery_items_category_len') then
    alter table public.gallery_items add constraint gallery_items_category_len check (category is null or char_length(category) <= 60);
  end if;
end $$;


-- ───────── 20261221000000_v18_editorial_biography.sql ─────────
/*
# DGHEC v18 — transformation éditoriale et biographique

Migration ADDITIVE : aucune migration existante n'est modifiée ni supprimée, aucune donnée n'est effacée.
Retour arrière : supabase/rollbacks/20261221000000_v18_editorial_biography_down.sql

1. `site_sections` : chapitres éditoriaux modifiables par le secrétariat (biographie longue, formation, parcours,
   engagement, HEC, pensée, vision). Une ligne PUBLIÉE remplace le texte de référence du site pour ce chapitre.
2. `quotes` : citations SOURCÉES (ouvrage + référence). Une citation n'est publiable que si elle est marquée
   « vérifiée sur le texte original » (contrainte de base de données).
3. `publications` : fiche détaillée d'un ouvrage (adresse, sous-titre, ISBN, couverture, thèmes, présentation, source).
4. `career_entries` : nouveau type « responsabilité publique » + indicateur « à valider ».
5. Sécurité : mêmes règles RLS et mêmes déclencheurs (rôles, audit) que les autres modules de contenu.
Aucune donnée fictive n'est insérée.
*/

-- ───────────── 1. site_sections ─────────────
create table if not exists public.site_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null,
  title text not null,
  kicker text,
  lead text,
  body text,
  image_url text,
  image_alt text,
  image_caption text,
  needs_validation boolean not null default false,
  validation_note text,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint site_sections_key_check check (section_key in ('portrait','formation','parcours','engagement','hec','pensee','vision')),
  constraint site_sections_image_url_format check (image_url is null or image_url ~ '^(https://|/)'),
  constraint site_sections_title_len check (char_length(title) between 1 and 300),
  constraint site_sections_body_len check (body is null or char_length(body) <= 40000),
  constraint site_sections_alt_required check (image_url is null or char_length(coalesce(image_alt, '')) > 0)
);
create unique index if not exists site_sections_key_uidx on public.site_sections (section_key);
create index if not exists site_sections_status_idx on public.site_sections (status);

-- ───────────── 2. quotes ─────────────
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  title text not null,                 -- la citation elle-même (sert de titre dans l'administration)
  source_title text not null,          -- ouvrage ou document d'origine
  source_reference text,               -- page, chapitre, ISBN, référence du document
  verified boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quotes_title_len check (char_length(title) between 1 and 600),
  constraint quotes_source_len check (char_length(source_title) between 1 and 300),
  -- Règle de fiabilité : une citation non vérifiée sur le texte original ne peut pas être publiée.
  constraint quotes_published_requires_verified check (status <> 'published' or verified)
);
create index if not exists quotes_status_idx on public.quotes (status);

-- Triggers updated_at, RLS, droits : même schéma que les modules de contenu V15–V17.
do $$
declare t text;
begin
  foreach t in array array['site_sections', 'quotes']
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_set_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);

    execute format('drop policy if exists public_read_published on public.%I', t);
    execute format($f$create policy public_read_published on public.%I for select to anon, authenticated using (status = 'published')$f$, t);
    execute format('drop policy if exists admin_read on public.%I', t);
    execute format('drop policy if exists admin_insert on public.%I', t);
    execute format('drop policy if exists admin_update on public.%I', t);
    execute format('drop policy if exists admin_delete on public.%I', t);
    execute format('create policy admin_read on public.%I for select to authenticated using (public.is_admin())', t);
    execute format($f$create policy admin_insert on public.%I for insert to authenticated with check (
      public.has_admin_role(array['super_admin','admin']) or (public.has_admin_role(array['editor']) and status = 'draft'))$f$, t);
    execute format($f$create policy admin_update on public.%I for update to authenticated
      using (public.has_admin_role(array['super_admin','admin','validator']) or (public.has_admin_role(array['editor']) and status = 'draft'))
      with check (public.has_admin_role(array['super_admin','admin','validator']) or (public.has_admin_role(array['editor']) and status = 'draft'))$f$, t);
    execute format($f$create policy admin_delete on public.%I for delete to authenticated using (public.has_admin_role(array['super_admin','admin']))$f$, t);

    execute format('drop trigger if exists zz_enforce_admin_role_rules on public.%I', t);
    execute format('create trigger zz_enforce_admin_role_rules before insert or update on public.%I for each row execute function public.enforce_admin_role_rules()', t);
    execute format('drop trigger if exists zz_log_admin_change on public.%I', t);
    execute format('create trigger zz_log_admin_change after insert or update or delete on public.%I for each row execute function public.log_admin_change()', t);
  end loop;
end $$;

-- ───────────── 3. publications : fiche détaillée ─────────────
alter table public.publications add column if not exists slug text;
alter table public.publications add column if not exists subtitle text;
alter table public.publications add column if not exists isbn text;
alter table public.publications add column if not exists cover_url text;
alter table public.publications add column if not exists cover_alt text;
alter table public.publications add column if not exists themes text;
alter table public.publications add column if not exists presentation text;
alter table public.publications add column if not exists source_note text;
alter table public.publications add column if not exists needs_validation boolean not null default false;
alter table public.publications add column if not exists validation_note text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'publications_cover_url_format') then
    alter table public.publications add constraint publications_cover_url_format check (cover_url is null or cover_url ~ '^(https://|/)');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'publications_slug_format') then
    alter table public.publications add constraint publications_slug_format check (slug is null or (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'publications_isbn_format') then
    alter table public.publications add constraint publications_isbn_format check (isbn is null or isbn ~ '^[0-9Xx -]{10,20}$');
  end if;
end $$;

create unique index if not exists publications_slug_key on public.publications (slug) where slug is not null;

-- ───────────── 4. career_entries : responsabilités publiques + indicateur « à valider » ─────────────
alter table public.career_entries add column if not exists needs_validation boolean not null default false;
alter table public.career_entries add column if not exists validation_note text;
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.career_entries'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%academique%'
  loop
    execute format('alter table public.career_entries drop constraint %I', c);
  end loop;
  alter table public.career_entries add constraint career_entries_kind_check check (kind in ('academique','professionnel','public'));
end $$;

-- ============================================================================
-- ÉTAPE FINALE : vous donner le rôle de super administrateur.
-- 1) Créez d'abord votre compte : Authentication > Users > Add user (Auto Confirm).
-- 2) Remplacez l'adresse ci-dessous par la vôtre, décommentez, puis exécutez.
-- ============================================================================
-- insert into public.admins (user_id, role)
-- select id, 'super_admin' from auth.users where email = 'votre@email.com';
