"use server"

import {
  createAppointmentCore,
  getAvailableSlotsCore,
  updateAppointmentStatusCore,
} from "@/lib/api/appointments-service"
import type { AppointmentStatus } from "@/lib/types"

export async function getAvailableSlotsAction(doctorId: string, date: string, slotDuration?: number) {
  return getAvailableSlotsCore(doctorId, date, slotDuration)
}

export async function createAppointmentAction(input: {
  doctor_id: string
  appointment_date: string
  start_time: string
  appointment_type: "video" | "audio" | "chat"
  reason_for_visit: string
}) {
  return createAppointmentCore(input)
}

export async function updateAppointmentStatusAction(
  appointmentId: string,
  nextStatus: AppointmentStatus,
  consultationNotes?: string,
) {
  return updateAppointmentStatusCore(appointmentId, nextStatus, consultationNotes)
}
