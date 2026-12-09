import { z } from "zod"
import type { AppointmentStatus, UserType } from "@/lib/types"

export const ACTIVE_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  "pending",
  "confirmed",
  "scheduled",
  "ongoing",
]

export const TERMINAL_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = ["completed", "cancelled", "no-show"]

export interface BookedWindow {
  startUtc: Date
  endUtc: Date
}

export interface GeneratedSlot {
  start_time: string
  end_time: string
  start_utc: string
  end_utc: string
}

export const createAppointmentInputSchema = z.object({
  doctor_id: z.string().uuid(),
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format (HH:MM)"),
  appointment_type: z.enum(["video", "audio", "chat"]),
  reason_for_visit: z.string().trim().min(3, "Reason for visit is required").max(1000),
})

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "completed", "cancelled", "no-show"]),
  consultation_notes: z.string().max(4000).optional(),
})

export function normalizeHHMM(timeStr: string): string {
  const parts = timeStr.trim().split(":")
  const hh = (parts[0] ?? "00").padStart(2, "0")
  const mm = (parts[1] ?? "00").padStart(2, "0")
  return `${hh}:${mm}`
}

/**
 * Converts an Addis Ababa local date ("YYYY-MM-DD") and time ("HH:MM") to a UTC Date.
 * Africa/Addis_Ababa is permanently UTC+03:00 with no DST.
 */
export function addisLocalToUtcDate(dateIso: string, timeStr: string): Date {
  const hhmm = normalizeHHMM(timeStr)
  const parsed = new Date(`${dateIso}T${hhmm}:00+03:00`)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid Addis Ababa date/time: ${dateIso} ${timeStr}`)
  }
  return parsed
}

export function addisLocalToUtcIso(dateIso: string, timeStr: string): string {
  return addisLocalToUtcDate(dateIso, timeStr).toISOString()
}

export function getAddisWeekday(dateIso: string): string {
  const utc = addisLocalToUtcDate(dateIso, "12:00")
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Africa/Addis_Ababa",
  }).format(utc)
}

export function utcToAddisDateAndTime(utcInput: Date | string): { date: string; time: string } {
  const d = typeof utcInput === "string" ? new Date(utcInput) : utcInput
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d)
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Addis_Ababa",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d)
  return { date, time }
}

export function windowsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime()
}

export function computeAvailableSlots(params: {
  dateIso: string
  availabilityStart: string
  availabilityEnd: string
  slotDurationMinutes?: number
  maxSlotsPerDay?: number
  bookedWindows: BookedWindow[]
  nowUtc?: Date
}): GeneratedSlot[] {
  const duration = Math.max(10, Math.min(180, params.slotDurationMinutes ?? 30))
  const maxSlots = Math.max(1, params.maxSlotsPerDay ?? 24)
  const nowUtc = params.nowUtc ?? new Date()

  const windowStartUtc = addisLocalToUtcDate(params.dateIso, params.availabilityStart)
  const windowEndUtc = addisLocalToUtcDate(params.dateIso, params.availabilityEnd)

  const slots: GeneratedSlot[] = []
  let cursorMs = windowStartUtc.getTime()
  const stepMs = duration * 60_000

  while (cursorMs + stepMs <= windowEndUtc.getTime() && slots.length < maxSlots) {
    const slotStart = new Date(cursorMs)
    const slotEnd = new Date(cursorMs + stepMs)

    const isPast = slotStart.getTime() <= nowUtc.getTime()
    const isBooked = params.bookedWindows.some((w) => windowsOverlap(slotStart, slotEnd, w.startUtc, w.endUtc))

    if (!isPast && !isBooked) {
      const startLocal = utcToAddisDateAndTime(slotStart).time
      const endLocal = utcToAddisDateAndTime(slotEnd).time
      slots.push({
        start_time: startLocal,
        end_time: endLocal,
        start_utc: slotStart.toISOString(),
        end_utc: slotEnd.toISOString(),
      })
    }

    cursorMs += stepMs
  }

  return slots
}

export function canTransitionAppointmentStatus(
  currentStatus: string,
  nextStatus: AppointmentStatus,
  actorRole: UserType,
): boolean {
  if ((TERMINAL_APPOINTMENT_STATUSES as readonly string[]).includes(currentStatus)) {
    return false
  }
  if (currentStatus === nextStatus) {
    return false
  }

  if (actorRole === "patient") {
    return nextStatus === "cancelled"
  }

  if (actorRole === "doctor") {
    if (currentStatus === "pending") {
      return nextStatus === "confirmed" || nextStatus === "cancelled" || nextStatus === "no-show" || nextStatus === "completed"
    }
    if (currentStatus === "confirmed" || currentStatus === "scheduled" || currentStatus === "ongoing") {
      return nextStatus === "completed" || nextStatus === "cancelled" || nextStatus === "no-show"
    }
    return false
  }

  if (actorRole === "admin") {
    return true
  }

  return false
}
