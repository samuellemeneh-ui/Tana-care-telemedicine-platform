import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import {
  ACTIVE_APPOINTMENT_STATUSES,
  addisLocalToUtcDate,
  canTransitionAppointmentStatus,
  computeAvailableSlots,
  createAppointmentInputSchema,
  getAddisWeekday,
  normalizeHHMM,
  updateAppointmentStatusSchema,
  utcToAddisDateAndTime,
  windowsOverlap,
  type BookedWindow,
} from "@/lib/booking"
import { ApiError } from "@/lib/api/http"
import type { AppointmentStatus, UserType } from "@/lib/types"

const uuidSchema = z.string().uuid()
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)")

export async function getAvailableSlotsCore(doctorId: string, date: string, slotDuration?: number) {
  if (!uuidSchema.safeParse(doctorId).success) {
    throw new ApiError(400, "Invalid doctor ID")
  }
  if (!dateSchema.safeParse(date).success) {
    throw new ApiError(400, "Invalid date format (YYYY-MM-DD)")
  }

  const supabase = await createClient()
  const dayOfWeek = getAddisWeekday(date)

  const { data: availabilityData } = await supabase
    .from("doctor_availability")
    .select("*")
    .eq("doctor_id", doctorId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)
    .maybeSingle()

  if (!availabilityData) {
    return []
  }

  const { data: bookedAppointments } = await supabase
    .from("appointments")
    .select("appointment_date,start_time,end_time,scheduled_start_utc,scheduled_end_utc,status")
    .eq("doctor_id", doctorId)
    .eq("appointment_date", date)
    .in("status", [...ACTIVE_APPOINTMENT_STATUSES])

  const bookedWindows: BookedWindow[] = (bookedAppointments ?? []).map((appt) => ({
    startUtc: appt.scheduled_start_utc
      ? new Date(appt.scheduled_start_utc)
      : addisLocalToUtcDate(appt.appointment_date, appt.start_time),
    endUtc: appt.scheduled_end_utc
      ? new Date(appt.scheduled_end_utc)
      : addisLocalToUtcDate(appt.appointment_date, appt.end_time),
  }))

  return computeAvailableSlots({
    dateIso: date,
    availabilityStart: availabilityData.start_time,
    availabilityEnd: availabilityData.end_time,
    slotDurationMinutes: slotDuration ?? availabilityData.slot_duration_minutes ?? 30,
    maxSlotsPerDay: availabilityData.max_slots_per_day ?? 24,
    bookedWindows,
  })
}

export async function createAppointmentCore(input: unknown) {
  const parsed = createAppointmentInputSchema.safeParse(input)
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid booking input")
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new ApiError(401, "Authentication required")
  }

  if (user.id === parsed.data.doctor_id) {
    throw new ApiError(400, "You cannot book an appointment with yourself")
  }

  const { data: doctor, error: doctorErr } = await supabase
    .from("public_doctor_profiles")
    .select("id,consultation_fee_birr")
    .eq("id", parsed.data.doctor_id)
    .maybeSingle()

  if (doctorErr || !doctor) {
    throw new ApiError(404, "Verified doctor not found")
  }

  const dayOfWeek = getAddisWeekday(parsed.data.appointment_date)
  const { data: availabilityData } = await supabase
    .from("doctor_availability")
    .select("*")
    .eq("doctor_id", parsed.data.doctor_id)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)
    .maybeSingle()

  if (!availabilityData) {
    throw new ApiError(400, "Doctor is not available on this date")
  }

  const slotDuration = availabilityData.slot_duration_minutes || 30
  const startHHMM = normalizeHHMM(parsed.data.start_time)
  const startUtc = addisLocalToUtcDate(parsed.data.appointment_date, startHHMM)
  const endUtc = new Date(startUtc.getTime() + slotDuration * 60_000)

  if (startUtc.getTime() <= Date.now()) {
    throw new ApiError(400, "Appointment time must be in the future")
  }

  const availStartUtc = addisLocalToUtcDate(parsed.data.appointment_date, availabilityData.start_time)
  const availEndUtc = addisLocalToUtcDate(parsed.data.appointment_date, availabilityData.end_time)
  if (startUtc.getTime() < availStartUtc.getTime() || endUtc.getTime() > availEndUtc.getTime()) {
    throw new ApiError(400, "Selected time slot is outside doctor working hours")
  }

  const { data: existing } = await supabase
    .from("appointments")
    .select("id,appointment_date,start_time,end_time,scheduled_start_utc,scheduled_end_utc")
    .eq("doctor_id", parsed.data.doctor_id)
    .eq("appointment_date", parsed.data.appointment_date)
    .in("status", [...ACTIVE_APPOINTMENT_STATUSES])

  const hasOverlap = (existing ?? []).some((appt) => {
    const bStart = appt.scheduled_start_utc
      ? new Date(appt.scheduled_start_utc)
      : addisLocalToUtcDate(appt.appointment_date, appt.start_time)
    const bEnd = appt.scheduled_end_utc
      ? new Date(appt.scheduled_end_utc)
      : addisLocalToUtcDate(appt.appointment_date, appt.end_time)
    return windowsOverlap(startUtc, endUtc, bStart, bEnd)
  })

  if (hasOverlap) {
    throw new ApiError(409, "This time slot has already been booked", "SLOT_CONFLICT")
  }

  const endHHMM = utcToAddisDateAndTime(endUtc).time

  const { data, error } = await supabase
    .from("appointments")
    .insert({
      patient_id: user.id,
      doctor_id: parsed.data.doctor_id,
      appointment_date: parsed.data.appointment_date,
      start_time: startHHMM,
      end_time: endHHMM,
      scheduled_start_utc: startUtc.toISOString(),
      scheduled_end_utc: endUtc.toISOString(),
      appointment_type: parsed.data.appointment_type,
      reason_for_visit: parsed.data.reason_for_visit,
      cost_birr: doctor.consultation_fee_birr ?? 0,
      status: "pending",
      payment_status: "pending",
    })
    .select()
    .single()

  if (error) {
    if (error.code === "23505") {
      throw new ApiError(409, "This time slot has already been booked", "SLOT_CONFLICT")
    }
    throw new ApiError(500, error.message)
  }

  return data
}

export async function updateAppointmentStatusCore(
  appointmentId: string,
  nextStatus: AppointmentStatus,
  consultationNotes?: string,
) {
  if (!uuidSchema.safeParse(appointmentId).success) {
    throw new ApiError(400, "Invalid appointment ID")
  }

  const parsed = updateAppointmentStatusSchema.safeParse({
    status: nextStatus,
    consultation_notes: consultationNotes,
  })
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid status update")
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new ApiError(401, "Authentication required")
  }

  const { data: userRow } = await supabase.from("users").select("user_type").eq("id", user.id).single()
  const actorRole = (userRow?.user_type ?? "patient") as UserType

  const { data: appt, error: apptErr } = await supabase
    .from("appointments")
    .select("id,patient_id,doctor_id,status")
    .eq("id", appointmentId)
    .maybeSingle()

  if (apptErr || !appt) {
    throw new ApiError(404, "Appointment not found")
  }

  const isOwner = appt.patient_id === user.id || appt.doctor_id === user.id || actorRole === "admin"
  if (!isOwner) {
    throw new ApiError(403, "Forbidden")
  }

  if (!canTransitionAppointmentStatus(appt.status, parsed.data.status, actorRole)) {
    throw new ApiError(409, `Transition from ${appt.status} to ${parsed.data.status} is not allowed`, "INVALID_TRANSITION")
  }

  const updatePayload: Record<string, unknown> = {
    status: parsed.data.status,
    updated_at: new Date().toISOString(),
  }
  if (parsed.data.consultation_notes !== undefined && actorRole !== "patient") {
    updatePayload.consultation_notes = parsed.data.consultation_notes
  }

  const { data: updated, error: updateErr } = await supabase
    .from("appointments")
    .update(updatePayload)
    .eq("id", appointmentId)
    .select()
    .single()

  if (updateErr) {
    throw new ApiError(500, updateErr.message)
  }

  return updated
}
