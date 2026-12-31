-- GSpace: redeem codes (join without waiting for approval) and admin-editable app settings.
--   create_redeem_code(label, max_uses, expires_at) -> app admin makes a code (label = who it is for)
--   revoke_redeem_code(id)                          -> app admin switches a code off
--   redeem_code(code)                               -> any signed-in user: 'member' (granted, use logged),
--                                                      'invalid' or 'throttled' (no grant). Returns instead of
--                                                      raising on a wrong code: a raised exception would roll
--                                                      back the attempt row and the throttle would never count.
--   gspace_settings (key/value jsonb)               -> anyone reads (loading quote), app admins write
-- Admins read codes and uses directly; every write goes through the functions. Wrong guesses are throttled
-- (10 per hour per user). Needs 20261031120000_roles_permissions.sql. NOT APPLIED until Gokul approves.
-- Client: Progress/src/auth/redeemCodes.js, Progress/src/auth/appSettings.js.

create table public.gspace_redeem_codes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  label      text not null default '' check (char_length(label) <= 120),
  max_uses   int not null default 1 check (max_uses between 1 and 1000),
  uses       int not null default 0,
  expires_at timestamptz,
  revoked    boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.gspace_redeem_uses (
  id          uuid primary key default gen_random_uuid(),
  code_id     uuid not null references public.gspace_redeem_codes (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  email       text not null default '',
  name        text,
  redeemed_at timestamptz not null default now(),
  unique (code_id, user_id)
);

create table public.gspace_redeem_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  at      timestamptz not null default now()
);
create index gspace_redeem_attempts_user_at on public.gspace_redeem_attempts (user_id, at desc);

create table public.gspace_settings (
  key        text primary key check (key in ('loading_quote', 'coming_soon')),
  value      jsonb not null check (pg_column_size(value) <= 16384),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

alter table public.gspace_redeem_codes enable row level security;
alter table public.gspace_redeem_uses enable row level security;
alter table public.gspace_redeem_attempts enable row level security;
alter table public.gspace_settings enable row level security;

revoke all on public.gspace_redeem_codes, public.gspace_redeem_uses, public.gspace_redeem_attempts, public.gspace_settings from anon, authenticated;
grant select on public.gspace_redeem_codes, public.gspace_redeem_uses to authenticated;
grant select on public.gspace_settings to anon, authenticated;
grant insert, update on public.gspace_settings to authenticated;

create policy gspace_codes_select on public.gspace_redeem_codes for select to authenticated
  using (public.has_app_role('gspace', 'admin'));
create policy gspace_uses_select on public.gspace_redeem_uses for select to authenticated
  using (public.has_app_role('gspace', 'admin'));
create policy gspace_settings_select on public.gspace_settings for select to anon, authenticated using (true);
create policy gspace_settings_insert on public.gspace_settings for insert to authenticated
  with check (public.has_app_role('gspace', 'admin'));
create policy gspace_settings_update on public.gspace_settings for update to authenticated
  using (public.has_app_role('gspace', 'admin')) with check (public.has_app_role('gspace', 'admin'));

-- Audit fields are stamped by the database, never taken from the client:
-- an admin write must not be able to attribute itself to someone else.
create function public.gspace_settings_stamp() returns trigger
language plpgsql volatile security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;
revoke all on function public.gspace_settings_stamp() from public, anon, authenticated;

create trigger gspace_settings_stamp_before_write
  before insert or update on public.gspace_settings
  for each row execute function public.gspace_settings_stamp();

create function public.create_redeem_code(p_label text default '', p_max_uses int default 1, p_expires_at timestamptz default null)
returns public.gspace_redeem_codes
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_row public.gspace_redeem_codes;
  v_raw text;
begin
  if not public.has_app_role('gspace', 'admin') then
    raise exception 'Only GSpace admins can create codes' using errcode = '42501';
  end if;
  if char_length(coalesce(p_label, '')) > 120 then
    raise exception 'Label must be 120 characters or fewer' using errcode = '22023';
  end if;
  if coalesce(p_max_uses, 1) not between 1 and 1000 then
    raise exception 'Max uses must be between 1 and 1000' using errcode = '22023';
  end if;
  if p_expires_at is not null and p_expires_at <= now() then
    raise exception 'Expiry must be in the future' using errcode = '22023';
  end if;
  -- A code collision must not fail creation: retry with a fresh code.
  for i in 1..3 loop
    v_raw := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    begin
      insert into public.gspace_redeem_codes (code, label, max_uses, expires_at, created_by)
      values ('GS-' || substr(v_raw, 1, 5) || '-' || substr(v_raw, 6, 5), coalesce(p_label, ''), coalesce(p_max_uses, 1), p_expires_at, (select auth.uid()))
      returning * into v_row;
      return v_row;
    exception when unique_violation then
      if i = 3 then raise; end if;
    end;
  end loop;
  return v_row;
end;
$$;

create function public.revoke_redeem_code(p_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.has_app_role('gspace', 'admin') then
    raise exception 'Only GSpace admins can revoke codes' using errcode = '42501';
  end if;
  update public.gspace_redeem_codes set revoked = true where id = p_id;
end;
$$;

create function public.redeem_code(p_code text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_code public.gspace_redeem_codes;
  v_email text;
  v_name text;
begin
  if v_uid is null then
    raise exception 'Sign in to redeem a code' using errcode = '42501';
  end if;
  -- Serialize per user: parallel guesses must not all read a count below
  -- the limit before any of them records its attempt.
  perform pg_advisory_xact_lock(hashtext('public.gspace_redeem_attempts'), hashtext(v_uid::text));
  if (select count(*) from public.gspace_redeem_attempts where user_id = v_uid and at > now() - interval '1 hour') >= 10 then
    return 'throttled';
  end if;

  select * into v_code from public.gspace_redeem_codes where code = upper(trim(coalesce(p_code, ''))) for update;
  if v_code.id is null or v_code.revoked or v_code.uses >= v_code.max_uses
     or (v_code.expires_at is not null and v_code.expires_at < now()) then
    insert into public.gspace_redeem_attempts (user_id) values (v_uid);
    delete from public.gspace_redeem_attempts
     where user_id = v_uid and at <= now() - interval '1 day';
    return 'invalid';
  end if;

  select coalesce(u.email, ''), left(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'), 200)
    into v_email, v_name from auth.users u where u.id = v_uid;

  insert into public.gspace_redeem_uses (code_id, user_id, email, name)
  values (v_code.id, v_uid, v_email, v_name)
  on conflict (code_id, user_id) do nothing;
  if found then
    update public.gspace_redeem_codes set uses = uses + 1 where id = v_code.id;
  end if;

  insert into public.user_roles (user_id, app, role) values (v_uid, 'gspace', 'member')
  on conflict (user_id, app) do nothing;

  update public.access_requests set status = 'approved', decided_at = now()
  where user_id = v_uid and app = 'gspace' and status = 'pending';
  return 'member';
end;
$$;

revoke execute on function public.create_redeem_code(text, int, timestamptz), public.revoke_redeem_code(uuid), public.redeem_code(text) from public, anon;
grant execute on function public.create_redeem_code(text, int, timestamptz), public.revoke_redeem_code(uuid), public.redeem_code(text) to authenticated;
