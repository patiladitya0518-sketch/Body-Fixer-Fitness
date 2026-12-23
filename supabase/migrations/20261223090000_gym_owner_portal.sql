-- Single-gym owner portal. Apply after the existing Body Fixer migrations.
begin;

create table public.gym_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.gym_owners enable row level security;
revoke all on public.gym_owners from public, anon, authenticated;
grant select on public.gym_owners to authenticated;
create policy gym_owners_read_self on public.gym_owners for select to authenticated
  using (user_id = (select auth.uid()));

-- No client can create/update/delete owner roles. Only the database administrator grants them.
create function public.is_gym_owner() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from public.gym_owners where user_id = (select auth.uid()));
$$;
revoke all on function public.is_gym_owner() from public, anon, authenticated;
grant execute on function public.is_gym_owner() to authenticated;

create table public.gym_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  phone text not null check (phone ~ '^[+]?[0-9]{10,15}$'),
  email text check (email is null or (char_length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')),
  plan text not null check (plan in ('monthly','quarterly','annual','undecided')),
  kind text not null check (kind in ('trial','membership')),
  preferred_date date,
  status text not null default 'new' check (status in ('new','contacted','booked','converted','closed')),
  created_at timestamptz not null default now(),
  check ((kind = 'trial' and preferred_date is not null) or (kind = 'membership' and preferred_date is null))
);
alter table public.gym_enquiries enable row level security;
revoke all on public.gym_enquiries from public, anon, authenticated;
grant insert (name, phone, email, plan, kind, preferred_date) on public.gym_enquiries to anon, authenticated;
grant select, delete on public.gym_enquiries to authenticated;
grant update (status) on public.gym_enquiries to authenticated;
create policy gym_enquiries_public_submit on public.gym_enquiries for insert to anon, authenticated
  with check (status = 'new' and (preferred_date is null or preferred_date >= (now() at time zone 'Asia/Kolkata')::date));
create policy gym_enquiries_owner_read on public.gym_enquiries for select to authenticated using ((select public.is_gym_owner()));
create policy gym_enquiries_owner_update on public.gym_enquiries for update to authenticated
  using ((select public.is_gym_owner())) with check ((select public.is_gym_owner()));
create policy gym_enquiries_owner_delete on public.gym_enquiries for delete to authenticated using ((select public.is_gym_owner()));
create index gym_enquiries_created_idx on public.gym_enquiries(created_at desc);

create table public.gym_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  phone text not null check (phone ~ '^[+]?[0-9]{10,15}$'),
  plan text not null check (plan in ('monthly','quarterly','annual')),
  starts_on date not null,
  expires_on date not null check (expires_on >= starts_on),
  created_at timestamptz not null default now()
);
alter table public.gym_members enable row level security;
revoke all on public.gym_members from public, anon, authenticated;
grant select, delete on public.gym_members to authenticated;
grant insert (name,phone,plan,starts_on,expires_on), update (name,phone,plan,starts_on,expires_on) on public.gym_members to authenticated;
create policy gym_members_owner_all on public.gym_members for all to authenticated
  using ((select public.is_gym_owner())) with check ((select public.is_gym_owner()));
create index gym_members_expiry_idx on public.gym_members(expires_on);

create table public.gym_attendance (
  member_id uuid not null references public.gym_members(id) on delete cascade,
  attended_on date not null default ((now() at time zone 'Asia/Kolkata')::date),
  created_at timestamptz not null default now(),
  primary key (member_id, attended_on)
);
alter table public.gym_attendance enable row level security;
revoke all on public.gym_attendance from public, anon, authenticated;
grant select, delete on public.gym_attendance to authenticated;
grant insert (member_id, attended_on) on public.gym_attendance to authenticated;
create policy gym_attendance_owner_read on public.gym_attendance for select to authenticated
  using ((select public.is_gym_owner()));
create policy gym_attendance_owner_insert on public.gym_attendance for insert to authenticated
  with check (
    (select public.is_gym_owner()) and attended_on = (now() at time zone 'Asia/Kolkata')::date
    and exists(select 1 from public.gym_members m
      where m.id = member_id and m.starts_on <= attended_on and m.expires_on >= attended_on)
  );
create policy gym_attendance_owner_delete on public.gym_attendance for delete to authenticated
  using ((select public.is_gym_owner()) and attended_on = (now() at time zone 'Asia/Kolkata')::date);
create index gym_attendance_day_idx on public.gym_attendance(attended_on);

-- Existing contact form remains public write-only; authorized owners may read and delete.
revoke select, update, delete on public.contact_messages from public, anon, authenticated;
grant select, delete on public.contact_messages to authenticated;
create policy contact_messages_owner_read on public.contact_messages for select to authenticated
  using ((select public.is_gym_owner()));
create policy contact_messages_owner_delete on public.contact_messages for delete to authenticated
  using ((select public.is_gym_owner()));

commit;
