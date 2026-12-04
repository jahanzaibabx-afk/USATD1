alter table public.profiles
  add column if not exists university text,
  add column if not exists current_semester_number integer;

comment on column public.profiles.current_semester_number is
  'Student progress number; dated academic terms remain in public.semesters.';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_current_semester_number_positive'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_current_semester_number_positive
      check (current_semester_number is null or current_semester_number >= 1)
      not valid;
  end if;
end;
$$;

create or replace function public.validate_profile_onboarding_completion()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.onboarding_completed then
      if nullif(btrim(new.display_name), '') is null
        or char_length(btrim(new.display_name)) > 100
        or nullif(btrim(new.university), '') is null
        or char_length(btrim(new.university)) > 200
        or nullif(btrim(new.degree_program), '') is null
        or char_length(btrim(new.degree_program)) > 100
        or new.current_semester_number is null
        or new.current_semester_number < 1 then
        raise exception 'Required onboarding fields are missing.'
          using errcode = '23514';
      end if;
    end if;
    return new;
  end if;

  if new.onboarding_completed and (
    old.onboarding_completed is distinct from new.onboarding_completed
    or old.display_name is distinct from new.display_name
    or old.university is distinct from new.university
    or old.degree_program is distinct from new.degree_program
    or old.current_semester_number is distinct from new.current_semester_number
    or nullif(btrim(new.display_name), '') is null
  ) then
    if nullif(btrim(new.display_name), '') is null
      or char_length(btrim(new.display_name)) > 100
      or nullif(btrim(new.university), '') is null
      or char_length(btrim(new.university)) > 200
      or nullif(btrim(new.degree_program), '') is null
      or char_length(btrim(new.degree_program)) > 100
      or new.current_semester_number is null
      or new.current_semester_number < 1 then
      raise exception 'Required onboarding fields are missing.'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_validate_onboarding_completion on public.profiles;
create trigger profiles_validate_onboarding_completion
before insert or update of
  onboarding_completed,
  display_name,
  university,
  degree_program,
  current_semester_number
on public.profiles
for each row
execute function public.validate_profile_onboarding_completion();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete to authenticated
  using (id = auth.uid());
