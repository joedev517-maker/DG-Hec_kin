#!/usr/bin/env bash
# Teste migrations + RLS sur un PostgreSQL LOCAL jetable (jamais sur la production).
# Prérequis : PostgreSQL en cours d'exécution et un rôle superutilisateur.
# Variables PG* standards (PGHOST, PGUSER, PGPASSWORD...) ; base de test : dghec_test
set -euo pipefail
cd "$(dirname "$0")/.."
DB=dghec_test
psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
P="psql -q -v ON_ERROR_STOP=1 -d $DB"
$P -f supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do echo "migration : $f"; $P -f "$f" 2>&1 | grep -v NOTICE || true; done
$P -f supabase/tests/10_rls_assertions.sql 2>&1 | grep -E "OK  |ECHEC|ERROR|PASSÉS" | sed "s/^psql:[^ ]* //"
$P -f supabase/tests/20_v17_roles_assertions.sql 2>&1 | grep -E "OK  |ECHEC|ERROR|PASSÉS" | sed "s/^psql:[^ ]* //"
$P -f supabase/tests/30_v18_assertions.sql 2>&1 | grep -E "OK  |ECHEC|ERROR|PASSÉS" | sed "s/^psql:[^ ]* //"
echo "--- retour arrière puis ré-application"
$P -f supabase/rollbacks/20261221000000_v18_editorial_biography_down.sql
$P -f supabase/rollbacks/20261220000000_v17_roles_audit_media_down.sql
$P -f supabase/rollbacks/20261219000000_admin_storage_down.sql
$P -f supabase/rollbacks/20261218000000_content_modules_and_hardening_down.sql >/dev/null 2>&1
$P -f supabase/migrations/20261218000000_content_modules_and_hardening.sql >/dev/null 2>&1
$P -f supabase/migrations/20261219000000_admin_storage.sql >/dev/null 2>&1
$P -f supabase/migrations/20261220000000_v17_roles_audit_media.sql >/dev/null 2>&1
$P -f supabase/migrations/20261221000000_v18_editorial_biography.sql >/dev/null 2>&1
echo "OK"
