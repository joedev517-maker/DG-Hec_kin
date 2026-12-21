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
alter table public.messages add constraint messages_email_format
  check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') not valid;
