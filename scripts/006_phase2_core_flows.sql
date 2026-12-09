-- Migration 006: Phase 2 core flows (UTC booking timestamps, double-booking unique index,
-- appointment lifecycle statuses, doctor verification workflow, and article view counter)

-- 1. Appointment UTC storage & lifecycle statuses
alter table public.appointments
  add column if not exists scheduled_start_utc timestamp with time zone,
  add column if not exists scheduled_end_utc timestamp with time zone;

-- Backfill existing rows interpreting naive appointment_date + start_time as Africa/Addis_Ababa (UTC+03:00)
update public.appointments
set
  scheduled_start_utc = ((appointment_date::text || ' ' || start_time::text)::timestamp at time zone 'Africa/Addis_Ababa'),
  scheduled_end_utc = ((appointment_date::text || ' ' || end_time::text)::timestamp at time zone 'Africa/Addis_Ababa')
where scheduled_start_utc is null or scheduled_end_utc is null;

-- Update status check constraint to support full Phase 2 lifecycle + legacy values
alter table public.appointments drop constraint if exists appointments_status_check;
alter table public.appointments
  add constraint appointments_status_check
  check (status in ('pending', 'confirmed', 'scheduled', 'ongoing', 'completed', 'cancelled', 'no-show'));

alter table public.appointments
  alter column status set default 'pending';

-- Prevent double-booking at the database level for active appointments
create unique index if not exists uq_appointments_doctor_utc_active
  on public.appointments (doctor_id, scheduled_start_utc)
  where scheduled_start_utc is not null
    and status in ('pending', 'confirmed', 'scheduled', 'ongoing');

create unique index if not exists uq_appointments_doctor_slot_active
  on public.appointments (doctor_id, appointment_date, start_time)
  where status in ('pending', 'confirmed', 'scheduled', 'ongoing');

-- 2. Doctor verification workflow fields
alter table public.doctors
  add column if not exists verification_status text not null default 'unsubmitted'
    check (verification_status in ('unsubmitted', 'pending', 'verified', 'rejected')),
  add column if not exists verification_notes text,
  add column if not exists submitted_for_verification_at timestamp with time zone;

update public.doctors
set verification_status = case
  when is_verified = true then 'verified'
  when license_number is not null and specialization is not null then 'pending'
  else 'unsubmitted'
end
where verification_status = 'unsubmitted';

-- Protect admin-only verification fields on public.doctors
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
      or new.total_consultations is distinct from old.total_consultations
      or new.verification_notes is distinct from old.verification_notes
      or new.verification_status = 'verified'
      or new.verification_status = 'rejected' then
      raise exception 'Only administrators can approve, reject, or modify verification and rating metrics';
    end if;
  end if;
  return new;
end;
$$;

-- 3. Safe view-count increment RPC for published health articles
create or replace function public.increment_article_view(p_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.health_articles
  set view_count = coalesce(view_count, 0) + 1
  where slug = p_slug
    and is_published = true;
end;
$$;

revoke all on function public.increment_article_view(text) from public;
grant execute on function public.increment_article_view(text) to anon, authenticated;
