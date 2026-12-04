create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  degree_program text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  start_date date not null,
  end_date date not null,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  code text check (code is null or char_length(code) <= 30),
  instructor text check (instructor is null or char_length(instructor) <= 100),
  color text not null default '#2457d6',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  description text check (description is null or char_length(description) <= 2000),
  deadline timestamptz not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  notes text check (notes is null or char_length(notes) <= 2000),
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  url text not null check (
    char_length(url) between 1 and 2048
    and url ~* '^https?://'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists semesters_user_start_idx on public.semesters(user_id, start_date desc);
create index if not exists courses_user_semester_idx on public.courses(user_id, semester_id);
create index if not exists assignments_user_deadline_idx on public.assignments(user_id, deadline);
create index if not exists assignments_course_idx on public.assignments(course_id);
create index if not exists tasks_user_status_idx on public.tasks(user_id, status);
create index if not exists resources_user_idx on public.resources(user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists set_semesters_updated_at on public.semesters;
create trigger set_semesters_updated_at before update on public.semesters for each row execute function public.set_updated_at();
drop trigger if exists set_courses_updated_at on public.courses;
create trigger set_courses_updated_at before update on public.courses for each row execute function public.set_updated_at();
drop trigger if exists set_assignments_updated_at on public.assignments;
create trigger set_assignments_updated_at before update on public.assignments for each row execute function public.set_updated_at();
drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();
drop trigger if exists set_resources_updated_at on public.resources;
create trigger set_resources_updated_at before update on public.resources for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles(id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.courses enable row level security;
alter table public.assignments enable row level security;
alter table public.tasks enable row level security;
alter table public.resources enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles for delete to authenticated using (id = auth.uid());

drop policy if exists "semesters_select_own" on public.semesters;
create policy "semesters_select_own" on public.semesters for select to authenticated using (user_id = auth.uid());
drop policy if exists "semesters_insert_own" on public.semesters;
create policy "semesters_insert_own" on public.semesters for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "semesters_update_own" on public.semesters;
create policy "semesters_update_own" on public.semesters for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "semesters_delete_own" on public.semesters;
create policy "semesters_delete_own" on public.semesters for delete to authenticated using (user_id = auth.uid());

drop policy if exists "courses_select_own" on public.courses;
create policy "courses_select_own" on public.courses for select to authenticated using (user_id = auth.uid());
drop policy if exists "courses_insert_own" on public.courses;
create policy "courses_insert_own" on public.courses for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.semesters s where s.id = semester_id and s.user_id = auth.uid())
);
drop policy if exists "courses_update_own" on public.courses;
create policy "courses_update_own" on public.courses for update to authenticated using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and exists (select 1 from public.semesters s where s.id = semester_id and s.user_id = auth.uid())
);
drop policy if exists "courses_delete_own" on public.courses;
create policy "courses_delete_own" on public.courses for delete to authenticated using (user_id = auth.uid());

drop policy if exists "assignments_select_own" on public.assignments;
create policy "assignments_select_own" on public.assignments for select to authenticated using (user_id = auth.uid());
drop policy if exists "assignments_insert_own" on public.assignments;
create policy "assignments_insert_own" on public.assignments for insert to authenticated with check (
  user_id = auth.uid()
  and (course_id is null or exists (select 1 from public.courses c where c.id = course_id and c.user_id = auth.uid()))
);
drop policy if exists "assignments_update_own" on public.assignments;
create policy "assignments_update_own" on public.assignments for update to authenticated using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and (course_id is null or exists (select 1 from public.courses c where c.id = course_id and c.user_id = auth.uid()))
);
drop policy if exists "assignments_delete_own" on public.assignments;
create policy "assignments_delete_own" on public.assignments for delete to authenticated using (user_id = auth.uid());

drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks for select to authenticated using (user_id = auth.uid());
drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks for delete to authenticated using (user_id = auth.uid());

drop policy if exists "resources_select_own" on public.resources;
create policy "resources_select_own" on public.resources for select to authenticated using (user_id = auth.uid());
drop policy if exists "resources_insert_own" on public.resources;
create policy "resources_insert_own" on public.resources for insert to authenticated with check (
  user_id = auth.uid()
  and (course_id is null or exists (select 1 from public.courses c where c.id = course_id and c.user_id = auth.uid()))
);
drop policy if exists "resources_update_own" on public.resources;
create policy "resources_update_own" on public.resources for update to authenticated using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and (course_id is null or exists (select 1 from public.courses c where c.id = course_id and c.user_id = auth.uid()))
);
drop policy if exists "resources_delete_own" on public.resources;
create policy "resources_delete_own" on public.resources for delete to authenticated using (user_id = auth.uid());
