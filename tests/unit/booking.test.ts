import { describe, expect, it } from "vitest"
import {
  addisLocalToUtcDate,
  addisLocalToUtcIso,
  canTransitionAppointmentStatus,
  computeAvailableSlots,
  createAppointmentInputSchema,
  getAddisWeekday,
  normalizeHHMM,
  updateAppointmentStatusSchema,
  utcToAddisDateAndTime,
  windowsOverlap,
} from "@/lib/booking"

describe("Addis Ababa UTC booking conversions", () => {
  it("normalizes HH:MM:SS and HH:MM strings", () => {
    expect(normalizeHHMM("9:5")).toBe("09:05")
    expect(normalizeHHMM("14:30:00")).toBe("14:30")
  })

  it("converts Africa/Addis_Ababa local times to UTC+03:00 accurately", () => {
    expect(addisLocalToUtcIso("2027-06-15", "09:30")).toBe("2027-06-15T06:30:00.000Z")
    expect(addisLocalToUtcIso("2027-12-01", "00:15")).toBe("2027-11-30T21:15:00.000Z")
  })

  it("converts UTC timestamps back into Addis Ababa local date and time", () => {
    expect(utcToAddisDateAndTime("2027-06-15T22:15:00.000Z")).toEqual({
      date: "2027-06-16",
      time: "01:15",
    })
  })

  it("resolves weekday names in Africa/Addis_Ababa", () => {
    expect(getAddisWeekday("2027-06-15")).toBe("Tuesday")
    expect(getAddisWeekday("2027-06-20")).toBe("Sunday")
  })
})

describe("Double-booking overlap and slot computation", () => {
  it("detects overlapping windows without false positives on adjacent boundaries", () => {
    const aStart = new Date("2027-06-15T06:00:00.000Z")
    const aEnd = new Date("2027-06-15T06:30:00.000Z")
    const adjacentStart = new Date("2027-06-15T06:30:00.000Z")
    const adjacentEnd = new Date("2027-06-15T07:00:00.000Z")
    const overlapStart = new Date("2027-06-15T06:15:00.000Z")
    const overlapEnd = new Date("2027-06-15T06:45:00.000Z")

    expect(windowsOverlap(aStart, aEnd, adjacentStart, adjacentEnd)).toBe(false)
    expect(windowsOverlap(aStart, aEnd, overlapStart, overlapEnd)).toBe(true)
  })

  it("filters out past and booked slots while preserving maxSlotsPerDay", () => {
    const slots = computeAvailableSlots({
      dateIso: "2027-06-15",
      availabilityStart: "09:00",
      availabilityEnd: "12:00",
      slotDurationMinutes: 30,
      maxSlotsPerDay: 3,
      nowUtc: addisLocalToUtcDate("2027-06-15", "09:15"),
      bookedWindows: [
        {
          startUtc: addisLocalToUtcDate("2027-06-15", "10:00"),
          endUtc: addisLocalToUtcDate("2027-06-15", "10:30"),
        },
      ],
    })

    // 09:00 is past relative to 09:15; 09:30 is open; 10:00 is booked; 10:30 and 11:00 are open (capped at 3)
    expect(slots.map((s) => s.start_time)).toEqual(["09:30", "10:30", "11:00"])
    expect(slots[0].start_utc).toBe("2027-06-15T06:30:00.000Z")
    expect(slots[0].end_utc).toBe("2027-06-15T07:00:00.000Z")
  })
})

describe("Appointment lifecycle transitions & validation", () => {
  it("enforces role-based appointment status transitions", () => {
    expect(canTransitionAppointmentStatus("pending", "cancelled", "patient")).toBe(true)
    expect(canTransitionAppointmentStatus("confirmed", "cancelled", "patient")).toBe(true)
    expect(canTransitionAppointmentStatus("pending", "confirmed", "patient")).toBe(false)
    expect(canTransitionAppointmentStatus("confirmed", "completed", "patient")).toBe(false)

    expect(canTransitionAppointmentStatus("pending", "confirmed", "doctor")).toBe(true)
    expect(canTransitionAppointmentStatus("confirmed", "completed", "doctor")).toBe(true)
    expect(canTransitionAppointmentStatus("confirmed", "no-show", "doctor")).toBe(true)
    expect(canTransitionAppointmentStatus("completed", "cancelled", "doctor")).toBe(false)
    expect(canTransitionAppointmentStatus("cancelled", "confirmed", "admin")).toBe(false)
  })

  it("validates appointment creation and status payloads via Zod", () => {
    const validBooking = createAppointmentInputSchema.safeParse({
      doctor_id: "11111111-1111-4111-8111-111111111111",
      appointment_date: "2027-06-15",
      start_time: "09:30",
      appointment_type: "video",
      reason_for_visit: "Persistent cough for four days",
    })
    expect(validBooking.success).toBe(true)

    const invalidBooking = createAppointmentInputSchema.safeParse({
      doctor_id: "not-a-uuid",
      appointment_date: "15-06-2027",
      start_time: "9:30",
      appointment_type: "in-person",
      reason_for_visit: "hi",
    })
    expect(invalidBooking.success).toBe(false)

    expect(updateAppointmentStatusSchema.safeParse({ status: "no-show" }).success).toBe(true)
    expect(updateAppointmentStatusSchema.safeParse({ status: "deleted" }).success).toBe(false)
  })
})
