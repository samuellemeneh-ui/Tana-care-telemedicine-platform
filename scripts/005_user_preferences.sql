-- Migration 005: User language & theme preferences on public.users

alter table public.users
  add column if not exists preferred_language text not null default 'en'
    check (preferred_language in ('en', 'am', 'om')),
  add column if not exists preferred_theme text not null default 'system'
    check (preferred_theme in ('light', 'dark', 'system'));

-- Ensure users can update only their own preferences (and admins can manage any)
drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
  on public.users for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Preserve user_type restrictions while storing preferred_language on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_type text;
  v_lang text;
begin
  v_user_type := case
    when coalesce(new.raw_user_meta_data ->> 'user_type', 'patient') = 'doctor' then 'doctor'
    else 'patient'
  end;

  v_lang := case
    when (new.raw_user_meta_data ->> 'preferred_language') in ('en', 'am', 'om')
      then (new.raw_user_meta_data ->> 'preferred_language')
    else 'en'
  end;

  insert into public.users (id, email, user_type, first_name, last_name, preferred_language)
  values (
    new.id,
    new.email,
    v_user_type,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    v_lang
  )
  on conflict (id) do nothing;

  if v_user_type = 'doctor' then
    insert into public.doctors (id, user_id, license_number, specialization)
    values (
      new.id,
      new.id,
      nullif(trim(coalesce(new.raw_user_meta_data ->> 'license_number', '')), ''),
      nullif(trim(coalesce(new.raw_user_meta_data ->> 'specialization', '')), '')
    )
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;
