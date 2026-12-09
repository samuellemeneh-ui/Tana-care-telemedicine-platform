import { createClient } from "@/lib/supabase/client"
import { ACTIVE_APPOINTMENT_STATUSES, addisLocalToUtcDate, computeAvailableSlots, getAddisWeekday, type BookedWindow } from "@/lib/booking"
import type { Appointment } from "@/lib/types"

export function isUpcomingAppointment(
  appointment: Pick<Appointment, "appointment_date" | "start_time" | "scheduled_start_utc">,
): boolean {
  const appointmentTime = appointment.scheduled_start_utc
    ? new Date(appointment.scheduled_start_utc)
    : addisLocalToUtcDate(appointment.appointment_date, appointment.start_time)
  return appointmentTime > new Date()
}

export async function getAvailableSlots(doctorId: string, date: string, slotDuration?: number) {
  const supabase = createClient()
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
    .select("appointment_date,start_time,end_time,scheduled_start_utc,scheduled_end_utc")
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
