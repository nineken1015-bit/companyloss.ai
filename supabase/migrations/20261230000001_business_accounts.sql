-- CompanyLoss AI v0.3.1: хувийн ба байгууллагын бүртгэл.
-- Зарчим: эрхийг зөвхөн өгөгдлийн сан шийднэ. Frontend-ийн шалгалт нь зөвхөн харагдацад хэрэгтэй.

create type public.org_role as enum ('OWNER', 'ADMIN', 'ANALYST', 'VIEWER');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (length(full_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  registration_number text check (length(registration_number) <= 40),
  country text not null check (length(btrim(country)) between 2 and 60),
  industry text not null check (length(btrim(industry)) between 2 and 80),
  company_email text not null check (length(company_email) <= 254 and company_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  company_size text not null check (company_size in ('1-10', '11-50', '51-200', '201-500', '500+')),
  logo_path text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- лого зөвхөн өөрийн байгууллагын хавтас руу заана
  constraint logo_in_own_folder check (logo_path is null or starts_with(logo_path, id::text || '/'))
);
create index organizations_created_by_idx on public.organizations (created_by);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.org_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id);

create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (email = lower(email)),
  role public.org_role not null check (role <> 'OWNER'),
  token_hash text not null unique,
  invited_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  cancelled_at timestamptz,
  last_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index organization_invitations_one_pending
  on public.organization_invitations (organization_id, email)
  where accepted_at is null and cancelled_at is null;
create index organization_invitations_inviter_idx on public.organization_invitations (invited_by, created_at);

-- organization_id = null бол хувийн тайлан (зөвхөн эзэн нь харна)
create table public.organization_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  title text not null check (length(btrim(title)) between 1 and 200),
  health_score int not null check (health_score between 0 and 100),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 500000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index organization_reports_org_idx on public.organization_reports (organization_id, created_at desc);
create index organization_reports_creator_idx on public.organization_reports (created_by, created_at desc);

-- ---------- туслах функцууд ----------

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.organizations for each row execute function public.touch_updated_at();
create trigger touch before update on public.organization_members for each row execute function public.touch_updated_at();
create trigger touch before update on public.organization_reports for each row execute function public.touch_updated_at();

create function public.sync_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(coalesce(new.email, '')), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;
create trigger on_auth_user after insert or update of email on auth.users
  for each row execute function public.sync_profile();

-- migration-аас өмнө бүртгүүлсэн хэрэглэгчид
insert into public.profiles (id, email)
select id, lower(email) from auth.users where email is not null
on conflict (id) do nothing;

-- security definer: RLS дотроос members хүснэгтийг рекурсгүй шалгана
create function public.my_role(org uuid) returns public.org_role
language sql stable security definer set search_path = '' as $$
  select role from public.organization_members where organization_id = org and user_id = auth.uid()
$$;

create function public.shares_org(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organization_members a
    join public.organization_members b using (organization_id)
    where a.user_id = auth.uid() and b.user_id = other)
$$;

create function public.require_verified_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from auth.users where id = uid and email_confirmed_at is not null) then
    raise exception 'email_not_verified' using errcode = '42501';
  end if;
  return uid;
end $$;

create function public.hash_token(token text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(token, 'UTF8')), 'hex')
$$;

-- ---------- байгууллага ба гишүүд ----------

create function public.create_organization(
  p_name text, p_registration_number text, p_country text, p_industry text, p_company_email text, p_company_size text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_verified_user(); org uuid;
begin
  insert into public.organizations (name, registration_number, country, industry, company_email, company_size, created_by)
  values (btrim(p_name), nullif(btrim(p_registration_number), ''), btrim(p_country), btrim(p_industry),
          lower(btrim(p_company_email)), p_company_size, uid)
  returning id into org;
  insert into public.organization_members (organization_id, user_id, role) values (org, uid, 'OWNER');
  return org;
end $$;

create function public.set_member_role(p_member uuid, p_role public.org_role) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_verified_user(); m public.organization_members; me public.org_role;
begin
  select * into m from public.organization_members where id = p_member;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform 1 from public.organizations where id = m.organization_id for update; -- зэрэг өөрчлөлтөөс хамгаална
  select * into m from public.organization_members where id = p_member;
  me := public.my_role(m.organization_id);
  if me is null or me not in ('OWNER', 'ADMIN') or (me = 'ADMIN' and (m.role = 'OWNER' or p_role = 'OWNER')) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if m.role = 'OWNER' and p_role <> 'OWNER' and
     (select count(*) from public.organization_members where organization_id = m.organization_id and role = 'OWNER') = 1 then
    raise exception 'last_owner';
  end if;
  update public.organization_members set role = p_role where id = p_member;
  -- урих эрхгүй болсон хүний илгээсэн урилга хүчингүй болно
  if p_role not in ('OWNER', 'ADMIN') then
    update public.organization_invitations set cancelled_at = now()
    where organization_id = m.organization_id and invited_by = m.user_id and accepted_at is null and cancelled_at is null;
  end if;
end $$;

-- өөрөө гарах, эсвэл гишүүн хасах
create function public.remove_member(p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_verified_user(); m public.organization_members; me public.org_role;
begin
  select * into m from public.organization_members where id = p_member;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform 1 from public.organizations where id = m.organization_id for update;
  select * into m from public.organization_members where id = p_member;
  me := public.my_role(m.organization_id);
  if me is null or (m.user_id <> uid and (me not in ('OWNER', 'ADMIN') or (me = 'ADMIN' and m.role = 'OWNER'))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if m.role = 'OWNER' and
     (select count(*) from public.organization_members where organization_id = m.organization_id and role = 'OWNER') = 1 then
    raise exception 'last_owner';
  end if;
  delete from public.organization_members where id = p_member;
  update public.organization_invitations set cancelled_at = now()
  where organization_id = m.organization_id and accepted_at is null and cancelled_at is null
    and (invited_by = m.user_id or email = (select email from public.profiles where id = m.user_id));
end $$;

-- ---------- урилга ----------

create function public.create_invitation(p_org uuid, p_email text, p_role public.org_role)
returns table (invitation_id uuid, token text)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_verified_user();
  addr text := lower(btrim(p_email));
  raw text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  new_id uuid;
begin
  perform 1 from public.organizations where id = p_org for update;
  if coalesce(public.my_role(p_org) not in ('OWNER', 'ADMIN'), true) or p_role = 'OWNER' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if addr !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(addr) > 254 then raise exception 'invalid_email'; end if;
  if exists (select 1 from public.organization_members m join public.profiles p on p.id = m.user_id
             where m.organization_id = p_org and p.email = addr) then
    raise exception 'already_member';
  end if;
  update public.organization_invitations i set cancelled_at = now()
  where i.organization_id = p_org and i.email = addr and i.accepted_at is null and i.cancelled_at is null and i.expires_at <= now();
  if exists (select 1 from public.organization_invitations i
             where i.organization_id = p_org and i.email = addr and i.accepted_at is null and i.cancelled_at is null) then
    raise exception 'already_invited';
  end if;
  -- имэйл урвуулан ашиглахаас хамгаалах хязгаар
  if (select count(*) from public.organization_invitations i where i.invited_by = uid and i.created_at > now() - interval '1 day') >= 50 then
    raise exception 'rate_limited';
  end if;
  insert into public.organization_invitations (organization_id, email, role, token_hash, invited_by, expires_at)
  values (p_org, addr, p_role, public.hash_token(raw), uid, now() + interval '7 days')
  returning id into new_id;
  return query select new_id, raw;
end $$;

create function public.cancel_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.organization_invitations;
begin
  perform public.require_verified_user();
  select * into i from public.organization_invitations where id = p_id;
  if not found or coalesce(public.my_role(i.organization_id) not in ('OWNER', 'ADMIN'), true) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.organization_invitations set cancelled_at = now() where id = p_id and accepted_at is null and cancelled_at is null;
end $$;

-- Edge Function хэрэглэнэ: дуудагч нь админ, token таарч байвал имэйлийн мэдээллийг өгнө. 60 секундэд нэг удаа.
create function public.claim_invitation_email(p_id uuid, p_token text)
returns table (email text, role public.org_role, organization_name text)
language plpgsql security definer set search_path = '' as $$
declare i public.organization_invitations;
begin
  perform public.require_verified_user();
  select * into i from public.organization_invitations v where v.id = p_id for update;
  if not found or coalesce(public.my_role(i.organization_id) not in ('OWNER', 'ADMIN'), true)
     or i.token_hash <> public.hash_token(p_token) or i.accepted_at is not null
     or i.cancelled_at is not null or i.expires_at <= now() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if i.last_sent_at > now() - interval '60 seconds' then raise exception 'rate_limited'; end if;
  update public.organization_invitations v set last_sent_at = now() where v.id = p_id;
  return query select i.email, i.role, o.name from public.organizations o where o.id = i.organization_id;
end $$;

-- урилгыг зөвхөн тухайн баталгаажсан имэйлийн эзэн харж, хүлээн авна
create function public.invitation_preview(p_token text)
returns table (organization_name text, role public.org_role, expires_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.require_verified_user();
begin
  return query
    select o.name, i.role, i.expires_at
    from public.organization_invitations i join public.organizations o on o.id = i.organization_id
    where i.token_hash = public.hash_token(p_token) and i.accepted_at is null and i.cancelled_at is null
      and i.expires_at > now() and i.email = (select lower(u.email) from auth.users u where u.id = uid);
end $$;

create function public.accept_invitation(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_verified_user(); i public.organization_invitations;
begin
  select * into i from public.organization_invitations where token_hash = public.hash_token(p_token) for update;
  if not found or i.accepted_at is not null or i.cancelled_at is not null or i.expires_at <= now()
     or i.email <> (select lower(email) from auth.users where id = uid) then
    raise exception 'invalid_invitation';
  end if;
  insert into public.organization_members (organization_id, user_id, role)
  values (i.organization_id, uid, i.role)
  on conflict (organization_id, user_id) do nothing; -- одоогийн эрхийг урилгаар өөрчлөхгүй
  update public.organization_invitations set accepted_at = now() where id = i.id;
  return i.organization_id;
end $$;

-- ---------- эрх (grants) ----------
-- Supabase анхнаасаа бүх эрх олгодог тул эхлээд бүгдийг хураана.

revoke all on public.profiles, public.organizations, public.organization_members,
  public.organization_invitations, public.organization_reports from public, anon, authenticated;

grant select on public.profiles, public.organizations, public.organization_members, public.organization_reports to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant update (name, registration_number, country, industry, company_email, company_size, logo_path) on public.organizations to authenticated;
grant delete on public.organizations to authenticated;
grant select (id, organization_id, email, role, invited_by, expires_at, accepted_at, cancelled_at, created_at)
  on public.organization_invitations to authenticated; -- token_hash уншигдахгүй
grant insert (organization_id, title, health_score, data) on public.organization_reports to authenticated; -- created_by-г хуурамчаар өгөхгүй
grant update (title, health_score, data) on public.organization_reports to authenticated; -- өөр байгууллага руу зөөхгүй
grant delete on public.organization_reports to authenticated;

-- зөвхөн энэ migration-ы функцуудыг нэрлэнэ (төслийн бусад функцэд хүрэхгүй)
revoke execute on function
  public.touch_updated_at(), public.sync_profile(),
  public.my_role(uuid), public.shares_org(uuid), public.require_verified_user(), public.hash_token(text),
  public.create_organization(text, text, text, text, text, text),
  public.set_member_role(uuid, public.org_role), public.remove_member(uuid),
  public.create_invitation(uuid, text, public.org_role), public.cancel_invitation(uuid),
  public.claim_invitation_email(uuid, text), public.invitation_preview(text), public.accept_invitation(text)
from public, anon, authenticated;
grant execute on function
  public.my_role(uuid), public.shares_org(uuid), public.require_verified_user(), public.hash_token(text),
  public.create_organization(text, text, text, text, text, text),
  public.set_member_role(uuid, public.org_role), public.remove_member(uuid),
  public.create_invitation(uuid, text, public.org_role), public.cancel_invitation(uuid),
  public.claim_invitation_email(uuid, text), public.invitation_preview(text), public.accept_invitation(text)
to authenticated;

-- ---------- Row Level Security ----------

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.organization_reports enable row level security;

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_org(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy organizations_read on public.organizations for select to authenticated
  using (public.my_role(id) is not null);
create policy organizations_update on public.organizations for update to authenticated
  using (public.my_role(id) in ('OWNER', 'ADMIN')) with check (public.my_role(id) in ('OWNER', 'ADMIN'));
create policy organizations_delete on public.organizations for delete to authenticated
  using (public.my_role(id) = 'OWNER');

create policy members_read on public.organization_members for select to authenticated
  using (public.my_role(organization_id) is not null);

create policy invitations_read on public.organization_invitations for select to authenticated
  using (public.my_role(organization_id) in ('OWNER', 'ADMIN'));

create policy reports_read on public.organization_reports for select to authenticated
  using (case when organization_id is null then created_by = auth.uid()
              else public.my_role(organization_id) is not null end);
create policy reports_insert on public.organization_reports for insert to authenticated
  with check (created_by = auth.uid() and
    (organization_id is null or public.my_role(organization_id) in ('OWNER', 'ADMIN', 'ANALYST')));
-- ANALYST зөвхөн өөрийн тайланг, OWNER/ADMIN бүх тайланг удирдана
create policy reports_update on public.organization_reports for update to authenticated
  using (case when organization_id is null then created_by = auth.uid()
              else coalesce(public.my_role(organization_id) in ('OWNER', 'ADMIN')
                   or (public.my_role(organization_id) = 'ANALYST' and created_by = auth.uid()), false) end);
create policy reports_delete on public.organization_reports for delete to authenticated
  using (case when organization_id is null then created_by = auth.uid()
              else coalesce(public.my_role(organization_id) in ('OWNER', 'ADMIN')
                   or (public.my_role(organization_id) = 'ANALYST' and created_by = auth.uid()), false) end);
