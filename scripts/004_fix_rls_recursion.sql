-- Migration 004: Break RLS policy recursion between public.users and public.appointments
-- Moves all cross-table checks into narrow SECURITY DEFINER boolean helpers
-- and restricts helper execution so anon cannot invoke them.

-- 1. Narrow SECURITY DEFINER boolean helpers (never return rows or expose other users' data)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then false
    else exists (
      select 1
      from public.users u
      where u.id = auth.uid()
        and u.user_type = 'admin'
    )
  end;
$$;

create or replace function public.is_doctor_for_patient(p_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null or p_patient_id is null then false
    else exists (
      select 1
      from public.appointments a
      where a.doctor_id = auth.uid()
        and a.patient_id = p_patient_id
    )
  end;
$$;

create or replace function public.is_appointment_participant(p_appointment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null or p_appointment_id is null then false
    else exists (
      select 1
      from public.appointments a
      where a.id = p_appointment_id
        and (a.patient_id = auth.uid() or a.doctor_id = auth.uid())
    )
  end;
$$;

create or replace function public.is_doctor_appointment_for_patient(p_appointment_id uuid, p_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null or p_appointment_id is null or p_patient_id is null then false
    else exists (
      select 1
      from public.appointments a
      where a.id = p_appointment_id
        and a.doctor_id = auth.uid()
        and a.patient_id = p_patient_id
    )
  end;
$$;

-- Revoke execute from public/anon; allow only authenticated sessions
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.is_doctor_for_patient(uuid) from public, anon;
grant execute on function public.is_doctor_for_patient(uuid) to authenticated;

revoke all on function public.is_appointment_participant(uuid) from public, anon;
grant execute on function public.is_appointment_participant(uuid) to authenticated;

revoke all on function public.is_doctor_appointment_for_patient(uuid, uuid) from public, anon;
grant execute on function public.is_doctor_appointment_for_patient(uuid, uuid) to authenticated;

-- 2. Recreate public.users policies (scoped TO authenticated so anon never evaluates helpers)
drop policy if exists "users_select_own" on public.users;
create policy "users_select_own"
  on public.users for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "users_select_admin" on public.users;
create policy "users_select_admin"
  on public.users for select
  to authenticated
  using (public.is_admin());

drop policy if exists "users_select_doctor_patients" on public.users;
create policy "users_select_doctor_patients"
  on public.users for select
  to authenticated
  using (public.is_doctor_for_patient(id));

drop policy if exists "users_insert_own" on public.users;
create policy "users_insert_own"
  on public.users for insert
  to authenticated
  with check (
    auth.uid() = id
    and user_type in ('patient', 'doctor')
  );

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
  on public.users for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- 3. Fix public.appointments policies (replace direct public.users query with public.is_admin())
drop policy if exists "appointments_select_own" on public.appointments;
create policy "appointments_select_own"
  on public.appointments for select
  to authenticated
  using (
    auth.uid() = patient_id
    or auth.uid() = doctor_id
    or public.is_admin()
  );

drop policy if exists "appointments_insert_own" on public.appointments;
create policy "appointments_insert_own"
  on public.appointments for insert
  to authenticated
  with check (auth.uid() = patient_id);

drop policy if exists "appointments_update_own" on public.appointments;
create policy "appointments_update_own"
  on public.appointments for update
  to authenticated
  using (auth.uid() = patient_id or auth.uid() = doctor_id or public.is_admin())
  with check (auth.uid() = patient_id or auth.uid() = doctor_id or public.is_admin());

-- 4. Fix public.doctors update policy (scope TO authenticated)
drop policy if exists "doctors_insert_own" on public.doctors;
create policy "doctors_insert_own"
  on public.doctors for insert
  to authenticated
  with check (
    auth.uid() = id
    and auth.uid() = user_id
    and is_verified = false
  );

drop policy if exists "doctors_update_own" on public.doctors;
create policy "doctors_update_own"
  on public.doctors for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- 5. Fix public.prescriptions policies (use helper functions instead of direct cross-table subqueries)
drop policy if exists "prescriptions_select_own" on public.prescriptions;
create policy "prescriptions_select_own"
  on public.prescriptions for select
  to authenticated
  using (
    auth.uid() = patient_id
    or auth.uid() = doctor_id
    or public.is_appointment_participant(appointment_id)
  );

drop policy if exists "prescriptions_insert_doctor" on public.prescriptions;
create policy "prescriptions_insert_doctor"
  on public.prescriptions for insert
  to authenticated
  with check (
    auth.uid() = doctor_id
    and exists (
      select 1 from public.doctors d
      where d.id = auth.uid()
    )
    and public.is_doctor_appointment_for_patient(appointment_id, patient_id)
  );

drop policy if exists "prescriptions_update_doctor" on public.prescriptions;
create policy "prescriptions_update_doctor"
  on public.prescriptions for update
  to authenticated
  using (auth.uid() = doctor_id)
  with check (auth.uid() = doctor_id);

drop policy if exists "prescriptions_delete_doctor" on public.prescriptions;
create policy "prescriptions_delete_doctor"
  on public.prescriptions for delete
  to authenticated
  using (auth.uid() = doctor_id);

-- 6. Split health_articles SELECT policy so anon never triggers public.is_admin()
drop policy if exists "articles_select_published" on public.health_articles;
create policy "articles_select_published"
  on public.health_articles for select
  using (is_published = true);

drop policy if exists "articles_select_own_or_admin" on public.health_articles;
create policy "articles_select_own_or_admin"
  on public.health_articles for select
  to authenticated
  using (auth.uid() = author_id or public.is_admin());

drop policy if exists "articles_update_own_or_admin" on public.health_articles;
create policy "articles_update_own_or_admin"
  on public.health_articles for update
  to authenticated
  using (auth.uid() = author_id or public.is_admin())
  with check (auth.uid() = author_id or public.is_admin());

drop policy if exists "articles_delete_own_or_admin" on public.health_articles;
create policy "articles_delete_own_or_admin"
  on public.health_articles for delete
  to authenticated
  using (auth.uid() = author_id or public.is_admin());

-- 7. Scope reviews write policies TO authenticated
drop policy if exists "reviews_update_own_or_admin" on public.reviews;
create policy "reviews_update_own_or_admin"
  on public.reviews for update
  to authenticated
  using (auth.uid() = patient_id or public.is_admin())
  with check (auth.uid() = patient_id or public.is_admin());

drop policy if exists "reviews_delete_own_or_admin" on public.reviews;
create policy "reviews_delete_own_or_admin"
  on public.reviews for delete
  to authenticated
  using (auth.uid() = patient_id or public.is_admin());
