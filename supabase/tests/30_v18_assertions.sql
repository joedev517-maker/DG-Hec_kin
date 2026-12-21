-- Tests V18 : chapitres éditoriaux, citations sourcées, fiches d'ouvrages, parcours « public ». S'exécute APRÈS 20_v17_roles_assertions.sql.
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

-- Données (rôle propriétaire) : une section publiée, une brouillon, une citation vérifiée publiée, une brouillon.
insert into site_sections(section_key, title, body, status) values ('portrait', 'Portrait publié', 'Texte', 'published');
insert into site_sections(section_key, title, body, status) values ('formation', 'Formation brouillon', 'Texte', 'draft');
select pg_temp.expect_error($q$insert into site_sections(section_key, title, status) values ('portrait', 'Doublon', 'draft')$q$, 'une seule ligne par chapitre');
select pg_temp.expect_error($q$insert into site_sections(section_key, title, status) values ('inconnu', 'x', 'draft')$q$, 'clé de chapitre inconnue refusée');
select pg_temp.expect_error($q$insert into site_sections(section_key, title, image_url, status) values ('hec', 'x', '/images/a.webp', 'draft')$q$, 'image sans texte alternatif refusée');

select pg_temp.expect_error($q$insert into quotes(title, source_title, status) values ('Citation non vérifiée', 'Ouvrage', 'published')$q$, 'citation non vérifiée non publiable');
insert into quotes(title, source_title, source_reference, verified, status) values ('Citation vérifiée', 'Ouvrage', 'p. 12', true, 'published');
insert into quotes(title, source_title, status) values ('Citation brouillon', 'Ouvrage', 'draft');
select pg_temp.expect_error($q$update quotes set status = 'published' where title = 'Citation brouillon'$q$, 'publication refusée tant que non vérifiée');

insert into career_entries(kind, title, status) values ('public', 'Responsabilité publique', 'published');
select pg_temp.expect_error($q$insert into career_entries(kind, title, status) values ('autre', 'x', 'draft')$q$, 'type de parcours inconnu refusé');
select pg_temp.expect_error($q$insert into publications(title, isbn) values ('x', 'pas un isbn !!')$q$, 'ISBN invalide refusé');
insert into publications(title, isbn, needs_validation, status) values ('Ouvrage V18', '978-2-336-00929-2', true, 'published');

-- Public (anon) : uniquement le publié, aucune écriture.
set role anon;
select pg_temp.expect_count($q$select count(*) from site_sections$q$, 1, 'anon ne voit que les chapitres publiés');
select pg_temp.expect_count($q$select count(*) from quotes$q$, 1, 'anon ne voit que les citations publiées');
select pg_temp.expect_error($q$insert into site_sections(section_key, title, status) values ('hec', 'x', 'published')$q$, 'anon ne peut pas écrire un chapitre');
select pg_temp.expect_error($q$update quotes set title = 'Piraté'$q$, 'anon ne peut pas modifier une citation');
reset role;

-- Éditeur : brouillons seulement.
set role authenticated; select set_config('request.jwt.claim.sub','44444444-4444-4444-4444-444444444444',false), set_config('request.jwt.claim.email','editeur@test.cd',false);
insert into site_sections(section_key, title, status) values ('hec', 'Brouillon éditeur', 'draft');
select pg_temp.expect_error($q$insert into site_sections(section_key, title, status) values ('vision', 'x', 'published')$q$, 'éditeur ne publie pas un chapitre');
select pg_temp.expect_error($q$update site_sections set status = 'published' where section_key = 'hec'$q$, 'éditeur ne peut pas publier');
select pg_temp.expect_count($q$with d as (delete from quotes where title = 'Citation brouillon' returning 1) select count(*) from d$q$, 0, 'éditeur ne supprime pas une citation');
select pg_temp.expect_count($q$select count(*) from site_sections$q$, 3, 'éditeur voit aussi les brouillons');
reset role;

-- Validateur : statut seulement.
set role authenticated; select set_config('request.jwt.claim.sub','55555555-5555-5555-5555-555555555555',false), set_config('request.jwt.claim.email','validateur@test.cd',false);
select pg_temp.expect_error($q$update site_sections set body = 'Modifié' where section_key = 'formation'$q$, 'validateur ne modifie pas le texte');
update site_sections set status = 'published' where section_key = 'formation';
select pg_temp.expect_count($q$select count(*) from site_sections where status = 'published'$q$, 2, 'validateur publie un chapitre');
reset role;

-- Administrateur : écriture complète + journal d'audit.
set role authenticated; select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333',false), set_config('request.jwt.claim.email','admin@test.cd',false);
update site_sections set body = 'Texte révisé' where section_key = 'portrait';
select pg_temp.expect_count($q$select count(*) from admin_audit_log where resource = 'site_sections'$q$, 3, 'journal d''audit des chapitres');
select pg_temp.expect_count($q$with d as (delete from quotes where title = 'Citation brouillon' returning 1) select count(*) from d$q$, 1, 'administrateur supprime une citation');
reset role;

do $$ begin raise notice 'TESTS V18 PASSÉS'; end $$;
