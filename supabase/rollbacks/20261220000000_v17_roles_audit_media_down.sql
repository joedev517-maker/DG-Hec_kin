-- Retour arrière de la V17 (à utiliser seulement si nécessaire ; les données du journal d'audit seraient perdues).
-- Restaure l'état V16 : tout compte de public.admins peut tout faire sur les contenus.
do $$
declare t text;
begin
  foreach t in array array['news_items','achievements','events','speeches','gallery_items','career_entries','publications']
  loop
    execute format('drop trigger if exists zz_enforce_admin_role_rules on public.%I', t);
    execute format('drop trigger if exists zz_log_admin_change on public.%I', t);
    execute format('drop policy if exists admin_read on public.%I', t);
    execute format('drop policy if exists admin_insert on public.%I', t);
    execute format('drop policy if exists admin_update on public.%I', t);
    execute format('drop policy if exists admin_delete on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
drop trigger if exists zz_log_admin_change on public.profiles;
drop trigger if exists zz_log_admin_change on public.messages;
drop trigger if exists zz_log_admin_change on public.admins;
drop policy if exists admin_read on public.profiles; drop policy if exists admin_insert on public.profiles;
drop policy if exists admin_update on public.profiles; drop policy if exists admin_delete on public.profiles;
create policy admin_write on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_read on public.messages; drop policy if exists admin_update on public.messages; drop policy if exists admin_delete on public.messages;
create policy admin_read on public.messages for select to authenticated using (public.is_admin());
create policy admin_update on public.messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_delete on public.messages for delete to authenticated using (public.is_admin());
drop function if exists public.enforce_admin_role_rules();
drop function if exists public.log_admin_change();
drop function if exists public.log_admin_event(text);
drop function if exists public.list_admins();
drop function if exists public.add_admin_by_email(text, text);
drop function if exists public.set_admin_role(uuid, text);
drop function if exists public.remove_admin(uuid);
drop table if exists public.admin_audit_log;
drop policy if exists documents_admin_select on storage.objects; drop policy if exists documents_admin_insert on storage.objects;
drop policy if exists documents_admin_update on storage.objects; drop policy if exists documents_admin_delete on storage.objects;
drop policy if exists documents_public_read on storage.objects;
drop policy if exists content_admin_insert on storage.objects;
create policy content_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'content' and public.is_admin());
drop policy if exists content_admin_update on storage.objects;
create policy content_admin_update on storage.objects for update to authenticated using (bucket_id = 'content' and public.is_admin()) with check (bucket_id = 'content' and public.is_admin());
drop policy if exists content_admin_delete on storage.objects;
create policy content_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'content' and public.is_admin());
drop function if exists public.has_admin_role(text[]);
drop function if exists public.admin_role();
alter table public.admins drop constraint if exists admins_role_check;
-- Le bucket « documents » et les colonnes admins.role / gallery_items.category sont volontairement conservés (aucune donnée supprimée).
