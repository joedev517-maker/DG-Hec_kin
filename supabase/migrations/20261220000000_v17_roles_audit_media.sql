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
