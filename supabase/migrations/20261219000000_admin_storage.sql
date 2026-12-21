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
