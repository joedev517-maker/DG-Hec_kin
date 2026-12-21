/*
 Retour arrière de 20261218000000_content_modules_and_hardening.sql
 ATTENTION : supprime les six tables de contenu ajoutées par cette migration ET leurs données.
 À n'exécuter que volontairement (sauvegarde préalable recommandée).
*/
drop table if exists public.news_items, public.achievements, public.events,
  public.speeches, public.gallery_items, public.career_entries cascade;

drop trigger if exists profiles_set_updated_at on public.profiles;
drop trigger if exists publications_set_updated_at on public.publications;
drop policy if exists public_read_published on public.publications;
create policy "Public can read publications" on public.publications for select to anon, authenticated using (true);
alter table public.publications drop column if exists status;
alter table public.messages drop constraint if exists messages_email_format;

-- Restaure la fonction de limite d'envoi de 20261217000000_admin_only_policies.sql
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
drop function if exists public.set_updated_at();
-- Les colonnes created_at/updated_at ajoutées à profiles/publications sont inoffensives et conservées.
