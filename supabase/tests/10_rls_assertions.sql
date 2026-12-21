-- Tests RLS / contraintes auto-vérifiants : toute assertion fausse lève une exception (psql -v ON_ERROR_STOP=1).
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

insert into auth.users(id) values ('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222');
insert into admins(user_id, role) values ('22222222-2222-2222-2222-222222222222', 'super_admin');
insert into news_items(slug,title,status,published_at) values ('pub-test','Publié','published',now()),('draft-test','Brouillon','draft',null);

set role anon;
select pg_temp.expect_count('select count(*) from news_items', 1, 'anon ne voit que le contenu publié');
select pg_temp.expect_error($q$insert into news_items(slug,title,status) values ('x','x','published')$q$, 'anon ne peut pas publier');
select pg_temp.expect_error('select count(*) from messages', 'anon ne peut pas lire les messages');
insert into messages(name,email,subject,body) values ('Jean Test','a@b.cd','Sujet test','Un message suffisamment long pour passer.');
select pg_temp.expect_error($q$insert into messages(name,email,subject,body) values ('Jean','c@d.cd','Sujet test','court')$q$, 'message trop court');
select pg_temp.expect_error($q$insert into messages(name,email,subject,body) values ('Jean','pas-un-email','Sujet test','Un message suffisamment long pour passer.')$q$, 'e-mail invalide');
select pg_temp.expect_error($q$insert into messages(name,email,subject,body,status) values ('Jean','e@f.cd','Sujet test','Un message suffisamment long pour passer.','read')$q$, 'status forcé interdit');
select pg_temp.expect_error($q$insert into messages(name,email,subject,body,created_at) values ('Jean','g@h.cd','Sujet test','Un message suffisamment long pour passer.','2000-01-01')$q$, 'fausse date created_at interdite');
reset role;

set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
select pg_temp.expect_count('select count(*) from news_items', 1, 'compte non-admin : pas de brouillons');
select pg_temp.expect_error($q$insert into news_items(slug,title,status) values ('y','y','published')$q$, 'compte non-admin ne peut pas écrire');
select pg_temp.expect_count('select count(*) from messages', 0, 'compte non-admin ne lit pas les messages');
update profiles set title = 'hack';  -- 0 ligne affectée attendue (RLS)
reset role;

set role authenticated; select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
select pg_temp.expect_count('select count(*) from news_items', 2, 'admin voit les brouillons');
insert into news_items(slug,title,status) values ('admin-ok','Admin','draft');
select pg_temp.expect_count('select count(*) from messages', 1, 'admin lit les messages');
select pg_temp.expect_error($q$insert into news_items(slug,title,status) values ('Slug Invalide','t','draft')$q$, 'slug invalide');
select pg_temp.expect_error($q$insert into news_items(slug,title,image_url) values ('img-bad','t','javascript:alert(1)')$q$, 'image_url javascript: refusée');
reset role;

-- Limite d'envoi : exactement 5 par e-mail
set role anon;
do $$ declare i int; ok int := 0; begin
  for i in 1..8 loop
    begin insert into messages(name,email,subject,body) values ('Spam Bot','spam@x.cd','Sujet '||i,'Un message suffisamment long pour passer.'); ok := ok + 1;
    exception when others then null; end;
  end loop;
  if ok <> 5 then raise exception 'ECHEC limite d''envoi : % acceptés au lieu de 5', ok; end if;
  raise notice 'OK   limite d''envoi : % acceptés sur 8', ok;
end $$;
reset role;

-- Stockage : seuls les admins déposent des fichiers dans le bucket « content »
select pg_temp.expect_count($q$select count(*) from storage.buckets where id='content' and public and file_size_limit=10485760$q$, 1, 'bucket content public, 10 Mo');
set role anon;
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values ('content','x.png')$q$, 'anon ne peut pas téléverser');
reset role;
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values ('content','x.png')$q$, 'non-admin ne peut pas téléverser');
reset role;
set role authenticated; select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
insert into storage.objects(bucket_id,name) values ('content','2026/ok.png');
select pg_temp.expect_count($q$select count(*) from storage.objects where bucket_id='content'$q$, 1, 'admin téléverse et liste');
delete from storage.objects where name='2026/ok.png';
reset role;
select 'TOUS LES TESTS SQL SONT PASSÉS' as resultat;
