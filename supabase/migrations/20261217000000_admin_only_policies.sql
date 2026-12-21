-- Les écritures et la lecture des messages sont réservées aux comptes listés dans admins.
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;

do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname='public'
    and tablename in ('messages','profiles','publications') and cmd <> 'INSERT' and policyname not like 'Public%'
    or schemaname='public' and tablename in ('profiles','publications') and cmd='INSERT'
  loop execute format('drop policy %I on public.%I', p.policyname, p.tablename); end loop;
end $$;

create policy admin_read on public.messages for select to authenticated using (public.is_admin());
create policy admin_update on public.messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_delete on public.messages for delete to authenticated using (public.is_admin());
create policy admin_write on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_write on public.publications for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke insert, update, delete, truncate on public.profiles, public.publications from anon;
revoke insert, update, delete, truncate on public.messages from anon;
revoke insert on public.messages from authenticated;
grant insert (name, email, phone, subject, body, status) on public.messages to anon, authenticated;

alter table public.messages add constraint messages_lengths check (
  char_length(name) between 2 and 120 and char_length(email) <= 200 and coalesce(char_length(phone),0) <= 30
  and char_length(subject) between 3 and 200 and char_length(body) between 20 and 5000) not valid;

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
