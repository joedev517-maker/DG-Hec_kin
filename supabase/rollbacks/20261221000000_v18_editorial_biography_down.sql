-- Retour arrière de la V18 (les chapitres et citations saisis dans l'administration seraient perdus).
do $$
declare t text;
begin
  foreach t in array array['site_sections','quotes']
  loop
    execute format('drop trigger if exists zz_log_admin_change on public.%I', t);
    execute format('drop trigger if exists zz_enforce_admin_role_rules on public.%I', t);
  end loop;
end $$;
drop table if exists public.site_sections;
drop table if exists public.quotes;
alter table public.publications drop constraint if exists publications_cover_url_format;
alter table public.publications drop constraint if exists publications_isbn_format;
alter table public.publications drop constraint if exists publications_slug_format;
drop index if exists public.publications_slug_key;
alter table public.publications drop column if exists slug, drop column if exists subtitle, drop column if exists isbn, drop column if exists cover_url,
  drop column if exists cover_alt, drop column if exists themes, drop column if exists presentation, drop column if exists source_note,
  drop column if exists needs_validation, drop column if exists validation_note;
-- Les étapes « public » doivent d'abord être converties avant de rétablir la contrainte d'origine.
update public.career_entries set kind = 'professionnel' where kind = 'public';
alter table public.career_entries drop constraint if exists career_entries_kind_check;
alter table public.career_entries add constraint career_entries_kind_check check (kind in ('academique','professionnel'));
alter table public.career_entries drop column if exists needs_validation, drop column if exists validation_note;
