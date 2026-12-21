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
