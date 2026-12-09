import { NextResponse } from "next/server"
import { z } from "zod"
import { ApiError, handleApiError, requireApiUser } from "@/lib/api/http"
import { createClient } from "@/lib/supabase/server"

const uuidSchema = z.string().uuid()

const updateDoctorBodySchema = z
  .object({
    specialization: z.string().trim().min(2).max(120).optional(),
    license_number: z.string().trim().min(3).max(80).optional(),
    experience_years: z.number().int().min(0).max(80).nullable().optional(),
    consultation_fee_birr: z.number().min(0).max(100000).nullable().optional(),
    qualification: z.string().trim().max(200).nullable().optional(),
    bio_extended: z.string().trim().max(4000).nullable().optional(),
    languages: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
    certifications: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
    submit_for_verification: z.boolean().optional(),
  })
  .strict()

export async function GET(
  _request: Request,
  context: { params: Promise<{ doctorId: string }> },
) {
  try {
    const { doctorId } = await context.params
    if (!uuidSchema.safeParse(doctorId).success) {
      throw new ApiError(400, "Invalid doctor ID")
    }

    const supabase = await createClient()
    const { data: publicDoc, error: publicErr } = await supabase
      .from("public_doctor_profiles")
      .select("*")
      .eq("id", doctorId)
      .maybeSingle()

    if (publicErr) {
      throw new Error(publicErr.message)
    }

    let doctor: Record<string, unknown> | null = publicDoc
    if (!doctor) {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data: selfOrAdminDoc } = await supabase
          .from("doctors")
          .select("*")
          .eq("id", doctorId)
          .maybeSingle()
        doctor = selfOrAdminDoc
      }
    }

    if (!doctor) {
      throw new ApiError(404, "Doctor not found")
    }

    const [{ data: availability }, { data: reviews }] = await Promise.all([
      supabase
        .from("doctor_availability")
        .select("*")
        .eq("doctor_id", doctorId)
        .eq("is_available", true)
        .order("day_of_week"),
      supabase
        .from("reviews")
        .select("id,rating,comment,is_anonymous,created_at")
        .eq("doctor_id", doctorId)
        .order("created_at", { ascending: false })
        .limit(20),
    ])

    return NextResponse.json({
      doctor,
      availability: availability ?? [],
      reviews: reviews ?? [],
    })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ doctorId: string }> },
) {
  try {
    const { doctorId } = await context.params
    if (!uuidSchema.safeParse(doctorId).success) {
      throw new ApiError(400, "Invalid doctor ID")
    }

    const { supabase, user, role } = await requireApiUser()
    if (user.id !== doctorId && role !== "admin") {
      throw new ApiError(403, "Forbidden")
    }

    const parsed = updateDoctorBodySchema.parse(await request.json())
    const nowIso = new Date().toISOString()

    const payload: Record<string, unknown> = {
      updated_at: nowIso,
    }
    if (parsed.specialization !== undefined) payload.specialization = parsed.specialization
    if (parsed.license_number !== undefined) payload.license_number = parsed.license_number
    if (parsed.experience_years !== undefined) payload.experience_years = parsed.experience_years
    if (parsed.consultation_fee_birr !== undefined) payload.consultation_fee_birr = parsed.consultation_fee_birr
    if (parsed.qualification !== undefined) payload.qualification = parsed.qualification
    if (parsed.bio_extended !== undefined) payload.bio_extended = parsed.bio_extended
    if (parsed.languages !== undefined) payload.languages = parsed.languages
    if (parsed.certifications !== undefined) payload.certifications = parsed.certifications
    if (parsed.submit_for_verification) {
      payload.verification_status = "pending"
      payload.submitted_for_verification_at = nowIso
    }

    const { data, error } = await supabase
      .from("doctors")
      .update(payload)
      .eq("id", doctorId)
      .select()
      .maybeSingle()

    if (error) {
      throw new ApiError(400, error.message)
    }
    if (!data) {
      throw new ApiError(404, "Doctor profile not found")
    }

    return NextResponse.json({ doctor: data })
  } catch (error) {
    return handleApiError(error)
  }
}
