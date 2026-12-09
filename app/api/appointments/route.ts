import { NextResponse } from "next/server"
import { z } from "zod"
import { createAppointmentCore } from "@/lib/api/appointments-service"
import { handleApiError, requireApiUser } from "@/lib/api/http"

const listAppointmentsQuerySchema = z.object({
  status: z
    .enum(["pending", "confirmed", "scheduled", "ongoing", "completed", "cancelled", "no-show"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export async function GET(request: Request) {
  try {
    const { supabase, user, role } = await requireApiUser()
    const { searchParams } = new URL(request.url)

    const queryParams = listAppointmentsQuerySchema.parse({
      status: searchParams.get("status") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    })

    const from = (queryParams.page - 1) * queryParams.limit
    const to = from + queryParams.limit - 1

    let query = supabase
      .from("appointments")
      .select(
        "*, doctor:doctors(id,specialization,consultation_fee_birr,users(first_name,last_name,profile_picture_url)), patient:users!patient_id(id,first_name,last_name,profile_picture_url)",
        { count: "exact" },
      )
      .order("appointment_date", { ascending: false })
      .order("start_time", { ascending: false })
      .range(from, to)

    if (role !== "admin") {
      query = query.or(`patient_id.eq.${user.id},doctor_id.eq.${user.id}`)
    }

    if (queryParams.status) {
      query = query.eq("status", queryParams.status)
    }

    const { data, error, count } = await query
    if (error) {
      throw new Error(error.message)
    }

    const total = count ?? 0
    return NextResponse.json({
      appointments: data ?? [],
      pagination: {
        page: queryParams.page,
        limit: queryParams.limit,
        total,
        pages: Math.max(1, Math.ceil(total / queryParams.limit)),
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const created = await createAppointmentCore(body)
    return NextResponse.json({ appointment: created }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
