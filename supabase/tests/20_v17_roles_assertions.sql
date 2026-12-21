-- Tests V17 : rôles, déclencheurs, journal d'audit, équipe, médias privés. Toute assertion fausse lève une exception.
-- S'exécute APRÈS 10_rls_assertions.sql (le compte 2222… y est déjà super_admin).
create or replace function pg_temp.expect_error(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'OK   % (refusé : %)', label, sqlerrm; return; end;
  raise exception 'ECHEC % : la requête aurait dû être refusée', label;
end $$;
create or replace function pg_temp.expect_count(q text, expected bigint, label text) returns void language plpgsql as $$
declare n bigint;
begin
  execute q into n;
  if n <> expected then raise exception 'ECHEC % : attendu %, obtenu %', label, expected, n; end if;
  raise notice 'OK   % (= %)', label, n;
end $$;

-- Comptes : 22 = super_admin, 33 = admin, 44 = éditeur (rôle par défaut), 55 = validateur
insert into auth.users(id, email) values
  ('33333333-3333-3333-3333-333333333333', 'admin@test.cd'),
  ('44444444-4444-4444-4444-444444444444', 'editeur@test.cd'),
  ('55555555-5555-5555-5555-555555555555', 'validateur@test.cd');
update auth.users set email = 'super@test.cd' where id = '22222222-2222-2222-2222-222222222222';
insert into admins(user_id) values ('44444444-4444-4444-4444-444444444444');
select pg_temp.expect_count($q$select count(*) from admins where user_id='44444444-4444-4444-4444-444444444444' and role='editor'$q$, 1, 'nouveau compte sans rôle = editor (moindre privilège)');
insert into admins(user_id, role) values ('33333333-3333-3333-3333-333333333333', 'admin'), ('55555555-5555-5555-5555-555555555555', 'validator');
select pg_temp.expect_error($q$insert into admins(user_id, role) values (gen_random_uuid(), 'root')$q$, 'rôle inconnu refusé par la contrainte');

insert into news_items(slug,title,status) values ('v17-brouillon','Brouillon V17','draft');
insert into speeches(slug,title,status,document_url) values
  ('discours-pub','Discours publié','published','/api/documents/2026/12/pub.pdf'),
  ('discours-brouillon','Discours brouillon','draft','/api/documents/2026/12/brouillon.pdf');
insert into storage.objects(bucket_id,name) values ('documents','2026/12/pub.pdf'),('documents','2026/12/brouillon.pdf');

-- ── Éditeur : brouillons seulement ──
set role authenticated; select set_config('request.jwt.claim.sub','44444444-4444-4444-4444-444444444444',false), set_config('request.jwt.claim.email','editeur@test.cd',false);
insert into news_items(slug,title,status) values ('par-editeur','Par l''éditeur','draft');
select pg_temp.expect_error($q$insert into news_items(slug,title,status) values ('editeur-publie','x','published')$q$, 'éditeur ne peut pas créer un contenu publié');
select pg_temp.expect_error($q$update news_items set status='published' where slug='par-editeur'$q$, 'éditeur ne peut pas publier');
update news_items set title='Titre modifié' where slug='par-editeur';
select pg_temp.expect_count($q$select count(*) from news_items where title='Titre modifié'$q$, 1, 'éditeur modifie son brouillon');
select pg_temp.expect_count($q$with d as (delete from news_items where slug='par-editeur' returning 1) select count(*) from d$q$, 0, 'éditeur ne peut pas supprimer (0 ligne supprimée)');
select pg_temp.expect_count($q$select count(*) from messages$q$, 0, 'éditeur ne lit pas les messages');
select pg_temp.expect_count($q$select count(*) from admin_audit_log$q$, 0, 'éditeur ne lit pas le journal');
select pg_temp.expect_error($q$select * from list_admins()$q$, 'éditeur ne peut pas lister l''équipe');
select pg_temp.expect_error($q$select add_admin_by_email('editeur@test.cd','super_admin')$q$, 'éditeur ne peut pas s''octroyer un rôle');
select pg_temp.expect_error($q$update admins set role='super_admin'$q$, 'éditeur ne peut pas écrire dans admins (aucun droit de table)');
insert into storage.objects(bucket_id,name) values ('documents','2026/12/editeur.pdf');
select pg_temp.expect_count($q$with d as (delete from storage.objects where name='2026/12/editeur.pdf' returning 1) select count(*) from d$q$, 0, 'éditeur ne peut pas supprimer un fichier');
reset role;

-- ── Validateur : statut seulement ──
set role authenticated; select set_config('request.jwt.claim.sub','55555555-5555-5555-5555-555555555555',false), set_config('request.jwt.claim.email','validateur@test.cd',false);
select pg_temp.expect_count($q$select count(*) from news_items where slug in ('v17-brouillon','par-editeur')$q$, 2, 'validateur voit les brouillons à valider');
select pg_temp.expect_error($q$update news_items set title='Piraté' where slug='v17-brouillon'$q$, 'validateur ne peut pas modifier le contenu');
select pg_temp.expect_error($q$insert into news_items(slug,title,status) values ('val-new','x','draft')$q$, 'validateur ne peut pas créer');
update news_items set status='published', published_at=now() where slug='v17-brouillon';
select pg_temp.expect_count($q$select count(*) from news_items where slug='v17-brouillon' and status='published'$q$, 1, 'validateur publie');
update news_items set status='draft' where slug='v17-brouillon';
select pg_temp.expect_count($q$select count(*) from news_items where slug='v17-brouillon' and status='draft'$q$, 1, 'validateur dépublie');
select pg_temp.expect_count($q$with d as (delete from news_items where slug='v17-brouillon' returning 1) select count(*) from d$q$, 0, 'validateur ne peut pas supprimer');
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values ('content','val.png')$q$, 'validateur ne peut pas téléverser');
select pg_temp.expect_count($q$select count(*) from messages$q$, 0, 'validateur ne lit pas les messages');
reset role;

-- ── Administrateur : tout le contenu, journal, mais pas l'équipe ──
set role authenticated; select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333',false), set_config('request.jwt.claim.email','admin@test.cd',false);
update news_items set status='published', published_at=now() where slug='v17-brouillon';
select pg_temp.expect_count($q$select (count(*) > 0)::int from messages$q$, 1, 'admin lit les messages');
select pg_temp.expect_error($q$select * from list_admins()$q$, 'admin ne gère pas l''équipe');
select pg_temp.expect_error($q$select set_admin_role('44444444-4444-4444-4444-444444444444','admin')$q$, 'admin ne peut pas changer un rôle');
select pg_temp.expect_count($q$select count(*) from admin_audit_log where actor_role='admin' and resource='news_items' and action='update'$q$, 1, 'admin lit le journal (action de publication tracée)');
select pg_temp.expect_error($q$update admin_audit_log set action='x'$q$, 'journal non modifiable');
select pg_temp.expect_error($q$delete from admin_audit_log$q$, 'journal non supprimable');
select pg_temp.expect_error($q$insert into admin_audit_log(action) values ('fausse-entree')$q$, 'journal non falsifiable');
reset role;

-- ── Super administrateur : équipe ──
set role authenticated; select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false), set_config('request.jwt.claim.email','super@test.cd',false);
select pg_temp.expect_count($q$select count(*) from list_admins()$q$, 4, 'super_admin liste l''équipe');
select set_admin_role('44444444-4444-4444-4444-444444444444', 'validator');
select pg_temp.expect_count($q$select count(*) from list_admins() where user_id='44444444-4444-4444-4444-444444444444' and role='validator'$q$, 1, 'super_admin change un rôle');
select pg_temp.expect_error($q$select set_admin_role('22222222-2222-2222-2222-222222222222','admin')$q$, 'le dernier super_admin ne peut pas être rétrogradé');
select pg_temp.expect_error($q$select remove_admin('22222222-2222-2222-2222-222222222222')$q$, 'le dernier super_admin ne peut pas être retiré');
select pg_temp.expect_error($q$select add_admin_by_email('inconnu@test.cd','editor')$q$, 'ajout d''un compte inexistant refusé');
select add_admin_by_email('editeur@test.cd', 'editor');
select pg_temp.expect_count($q$select count(*) from admin_audit_log where resource='admins'$q$, 2, 'changements de rôle tracés dans le journal');
select log_admin_event('login');
select pg_temp.expect_count($q$select count(*) from admin_audit_log where action='login' and actor_email='super@test.cd'$q$, 1, 'connexion journalisée');
select log_admin_event('nimporte-quoi');
select pg_temp.expect_count($q$select count(*) from admin_audit_log where action='nimporte-quoi'$q$, 0, 'événement hors liste blanche ignoré');
reset role;

-- ── Visiteur et compte non administrateur ──
set role anon;
select pg_temp.expect_error($q$select * from admin_audit_log$q$, 'anon ne lit pas le journal');
select pg_temp.expect_error($q$select log_admin_event('login')$q$, 'anon ne peut pas écrire un événement');
select pg_temp.expect_error($q$select * from list_admins()$q$, 'anon ne liste pas l''équipe');
select pg_temp.expect_count($q$select count(*) from storage.objects where bucket_id='documents' and name='2026/12/pub.pdf'$q$, 1, 'visiteur lit un PDF référencé par un discours PUBLIÉ');
select pg_temp.expect_count($q$select count(*) from storage.objects where bucket_id='documents' and name='2026/12/brouillon.pdf'$q$, 0, 'visiteur ne lit pas un PDF de discours en BROUILLON');
select pg_temp.expect_count($q$select count(*) from speeches where status='draft'$q$, 0, 'visiteur ne voit aucun discours en brouillon');
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values ('documents','anon.pdf')$q$, 'anon ne peut pas déposer dans documents');
reset role;
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false), set_config('request.jwt.claim.email','user@test.cd',false);
select pg_temp.expect_count($q$select count(*) from storage.objects where bucket_id='documents' and name='2026/12/brouillon.pdf'$q$, 0, 'compte non-admin ne lit pas un PDF en brouillon');
select log_admin_event('login');
select pg_temp.expect_count($q$select count(*) from admin_audit_log$q$, 0, 'compte non-admin ne lit pas le journal');
reset role;
select pg_temp.expect_count($q$select count(*) from admin_audit_log where actor_email='user@test.cd'$q$, 0, 'compte non-admin ne peut pas écrire d''événement de session');

select pg_temp.expect_count($q$select count(*) from storage.buckets where id='documents' and not public$q$, 1, 'bucket documents PRIVÉ');
select pg_temp.expect_count($q$select count(*) from storage.buckets where id='content' and public$q$, 1, 'bucket content public');
select 'TESTS SQL V17 PASSÉS' as resultat;
