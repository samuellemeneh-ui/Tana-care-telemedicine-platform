import { NextResponse } from "next/server"
import { z } from "zod"
import { getAvailableSlotsCore } from "@/lib/api/appointments-service"
import { ApiError, handleApiError } from "@/lib/api/http"
import { createClient } from "@/lib/supabase/server"

const uuidSchema = z.string().uuid()
const querySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date query parameter must be YYYY-MM-DD"),
  duration: z.coerce.number().int().min(10).max(180).optional(),
})

export async function GET(
  request: Request,
  context: { params: Promise<{ doctorId: string }> },
) {
  try {
    const { doctorId } = await context.params
    if (!uuidSchema.safeParse(doctorId).success) {
      throw new ApiError(400, "Invalid doctor ID")
    }

    const { searchParams } = new URL(request.url)
    const parsed = querySchema.parse({
      date: searchParams.get("date") ?? "",
      duration: searchParams.get("duration") ?? undefined,
    })

    const supabase = await createClient()
    const { data: doctor, error: docErr } = await supabase
      .from("public_doctor_profiles")
      .select("id")
      .eq("id", doctorId)
      .maybeSingle()

    if (docErr) {
      throw new Error(docErr.message)
    }

    if (!doctor) {
      throw new ApiError(404, "Verified doctor not found")
    }

    const slots = await getAvailableSlotsCore(doctorId, parsed.date, parsed.duration)
    return NextResponse.json({
      doctor_id: doctorId,
      date: parsed.date,
      timezone: "Africa/Addis_Ababa",
      slots,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
