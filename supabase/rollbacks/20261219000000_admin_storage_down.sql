/* Retour arrière de 20261219000000_admin_storage.sql.
   Supprime les politiques ; le bucket « content » n'est supprimé que s'il est vide
   (supprimer des fichiers se fait via l'API Storage / le tableau de bord, pas en SQL). */
drop policy if exists content_admin_select on storage.objects;
drop policy if exists content_admin_insert on storage.objects;
drop policy if exists content_admin_update on storage.objects;
drop policy if exists content_admin_delete on storage.objects;
delete from storage.buckets where id = 'content' and not exists (select 1 from storage.objects where bucket_id = 'content');
