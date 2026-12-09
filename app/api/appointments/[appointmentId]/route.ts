import { NextResponse } from "next/server"
import { z } from "zod"
import { updateAppointmentStatusCore } from "@/lib/api/appointments-service"
import { ApiError, handleApiError, requireApiUser } from "@/lib/api/http"
import { updateAppointmentStatusSchema } from "@/lib/booking"

const uuidSchema = z.string().uuid()

export async function GET(
  _request: Request,
  context: { params: Promise<{ appointmentId: string }> },
) {
  try {
    const { appointmentId } = await context.params
    if (!uuidSchema.safeParse(appointmentId).success) {
      throw new ApiError(400, "Invalid appointment ID")
    }

    const { supabase, user, role } = await requireApiUser()
    const { data, error } = await supabase
      .from("appointments")
      .select(
        "*, doctor:doctors(id,specialization,consultation_fee_birr,users(first_name,last_name,profile_picture_url)), patient:users!patient_id(id,first_name,last_name,profile_picture_url)",
      )
      .eq("id", appointmentId)
      .maybeSingle()

    if (error) {
      throw new Error(error.message)
    }

    if (!data) {
      throw new ApiError(404, "Appointment not found")
    }

    if (role !== "admin" && data.patient_id !== user.id && data.doctor_id !== user.id) {
      throw new ApiError(403, "Forbidden")
    }

    return NextResponse.json({ appointment: data })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ appointmentId: string }> },
) {
  try {
    const { appointmentId } = await context.params
    const body = await request.json()
    const parsed = updateAppointmentStatusSchema.parse(body)
    const updated = await updateAppointmentStatusCore(
      appointmentId,
      parsed.status,
      parsed.consultation_notes,
    )
    return NextResponse.json({ appointment: updated })
  } catch (error) {
    return handleApiError(error)
  }
}
