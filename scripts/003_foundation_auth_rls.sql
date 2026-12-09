-- Migration 003: Foundation auth, doctor trigger, RLS hardening, and safe public views

-- 1. Allow newly signed-up doctors to have an initial row before completing profile details
alter table public.doctors alter column license_number drop not null;
alter table public.doctors alter column specialization drop not null;

-- 2. Helper function to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid()
      and user_type = 'admin'
  );
$$;

-- 3. Update signup trigger: forbid 'admin' from client metadata and create doctors row for doctor signups
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_type text;
begin
  v_user_type := case
    when coalesce(new.raw_user_meta_data ->> 'user_type', 'patient') = 'doctor' then 'doctor'
    else 'patient'
  end;

  insert into public.users (id, email, user_type, first_name, last_name)
  values (
    new.id,
    new.email,
    v_user_type,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', '')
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

-- 4. Prevent privilege escalation via direct table updates
create or replace function public.prevent_user_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_type is distinct from old.user_type then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only administrators can change user roles';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_user_role_escalation on public.users;
create trigger trg_prevent_user_role_escalation
  before update on public.users
  for each row
  execute function public.prevent_user_role_escalation();

create or replace function public.prevent_doctor_privileged_field_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.is_verified is distinct from old.is_verified
      or new.rating is distinct from old.rating
      or new.total_consultations is distinct from old.total_consultations then
      raise exception 'Only administrators or system workflows can modify verification or rating metrics';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_doctor_privileged_field_changes on public.doctors;
create trigger trg_prevent_doctor_privileged_field_changes
  before update on public.doctors
  for each row
  execute function public.prevent_doctor_privileged_field_changes();

-- 5. Ensure RLS is enabled on all tables
alter table public.users enable row level security;
alter table public.doctors enable row level security;
alter table public.doctor_availability enable row level security;
alter table public.appointments enable row level security;
alter table public.medical_history enable row level security;
alter table public.prescriptions enable row level security;
alter table public.health_articles enable row level security;
alter table public.reviews enable row level security;

-- 6. Users RLS policies
drop policy if exists "users_insert_own" on public.users;
create policy "users_insert_own"
  on public.users for insert
  with check (
    auth.uid() = id
    and user_type in ('patient', 'doctor')
  );

drop policy if exists "users_select_admin" on public.users;
create policy "users_select_admin"
  on public.users for select
  using (public.is_admin());

drop policy if exists "users_select_doctor_patients" on public.users;
create policy "users_select_doctor_patients"
  on public.users for select
  using (
    exists (
      select 1
      from public.appointments a
      where a.patient_id = users.id
        and a.doctor_id = auth.uid()
    )
  );

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
  on public.users for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- 7. Doctors RLS policies
drop policy if exists "doctors_insert_own" on public.doctors;
create policy "doctors_insert_own"
  on public.doctors for insert
  with check (
    auth.uid() = id
    and auth.uid() = user_id
    and is_verified = false
  );

drop policy if exists "doctors_update_own" on public.doctors;
create policy "doctors_update_own"
  on public.doctors for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- 8. Doctor Availability missing UPDATE / DELETE policies
drop policy if exists "doctor_availability_update_own" on public.doctor_availability;
create policy "doctor_availability_update_own"
  on public.doctor_availability for update
  using (
    exists (
      select 1 from public.doctors d
      where d.id = doctor_availability.doctor_id
        and d.id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.doctors d
      where d.id = doctor_availability.doctor_id
        and d.id = auth.uid()
    )
  );

drop policy if exists "doctor_availability_delete_own" on public.doctor_availability;
create policy "doctor_availability_delete_own"
  on public.doctor_availability for delete
  using (
    exists (
      select 1 from public.doctors d
      where d.id = doctor_availability.doctor_id
        and d.id = auth.uid()
    )
  );

-- 9. Medical History missing UPDATE / DELETE policies (strictly patient-owned)
drop policy if exists "medical_history_update_own" on public.medical_history;
create policy "medical_history_update_own"
  on public.medical_history for update
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id);

drop policy if exists "medical_history_delete_own" on public.medical_history;
create policy "medical_history_delete_own"
  on public.medical_history for delete
  using (auth.uid() = patient_id);

-- 10. Prescriptions missing INSERT / UPDATE / DELETE policies (doctors only for their own patients/appointments)
drop policy if exists "prescriptions_insert_doctor" on public.prescriptions;
create policy "prescriptions_insert_doctor"
  on public.prescriptions for insert
  with check (
    auth.uid() = doctor_id
    and exists (
      select 1 from public.doctors d
      where d.id = auth.uid()
    )
    and exists (
      select 1 from public.appointments a
      where a.id = prescriptions.appointment_id
        and a.doctor_id = auth.uid()
        and a.patient_id = prescriptions.patient_id
    )
  );

drop policy if exists "prescriptions_update_doctor" on public.prescriptions;
create policy "prescriptions_update_doctor"
  on public.prescriptions for update
  using (auth.uid() = doctor_id)
  with check (auth.uid() = doctor_id);

drop policy if exists "prescriptions_delete_doctor" on public.prescriptions;
create policy "prescriptions_delete_doctor"
  on public.prescriptions for delete
  using (auth.uid() = doctor_id);

-- 11. Health articles & Reviews update/delete policies
drop policy if exists "articles_select_published" on public.health_articles;
create policy "articles_select_published"
  on public.health_articles for select
  using (is_published = true or auth.uid() = author_id or public.is_admin());

drop policy if exists "articles_update_own_or_admin" on public.health_articles;
create policy "articles_update_own_or_admin"
  on public.health_articles for update
  using (auth.uid() = author_id or public.is_admin())
  with check (auth.uid() = author_id or public.is_admin());

drop policy if exists "articles_delete_own_or_admin" on public.health_articles;
create policy "articles_delete_own_or_admin"
  on public.health_articles for delete
  using (auth.uid() = author_id or public.is_admin());

drop policy if exists "reviews_update_own_or_admin" on public.reviews;
create policy "reviews_update_own_or_admin"
  on public.reviews for update
  using (auth.uid() = patient_id or public.is_admin())
  with check (auth.uid() = patient_id or public.is_admin());

drop policy if exists "reviews_delete_own_or_admin" on public.reviews;
create policy "reviews_delete_own_or_admin"
  on public.reviews for delete
  using (auth.uid() = patient_id or public.is_admin());

-- 12. Safe public views that never expose email or phone_number
create or replace view public.public_doctor_profiles as
select
  d.id,
  d.user_id,
  d.specialization,
  d.experience_years,
  d.qualification,
  d.consultation_fee_birr,
  d.is_verified,
  d.is_active,
  d.rating,
  d.total_consultations,
  d.response_time_minutes,
  d.languages,
  d.certifications,
  d.bio_extended,
  u.first_name,
  u.last_name,
  u.profile_picture_url,
  u.bio
from public.doctors d
join public.users u on u.id = d.user_id
where d.is_active = true
  and d.is_verified = true;

create or replace view public.appointment_doctor_profiles as
select
  d.id,
  d.user_id,
  d.specialization,
  u.first_name,
  u.last_name,
  u.profile_picture_url
from public.doctors d
join public.users u on u.id = d.user_id
where exists (
  select 1
  from public.appointments a
  where a.doctor_id = d.id
    and a.patient_id = auth.uid()
);

create or replace view public.public_article_authors as
select
  u.id,
  u.first_name,
  u.last_name
from public.users u
where exists (
  select 1
  from public.health_articles ha
  where ha.author_id = u.id
    and ha.is_published = true
);

grant select on public.public_doctor_profiles to anon, authenticated;
grant select on public.appointment_doctor_profiles to authenticated;
grant select on public.public_article_authors to anon, authenticated;
