import { NextResponse } from "next/server"
import { z } from "zod"
import { ApiError, handleApiError, requireApiUser } from "@/lib/api/http"
import { createClient } from "@/lib/supabase/server"

const listDoctorsQuerySchema = z.object({
  specialization: z.string().trim().min(1).max(120).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

const doctorProfileBodySchema = z.object({
  specialization: z.string().trim().min(2).max(120),
  license_number: z.string().trim().min(3).max(80),
  experience_years: z.number().int().min(0).max(80).nullable().optional(),
  consultation_fee_birr: z.number().min(0).max(100000).nullable().optional(),
  qualification: z.string().trim().max(200).nullable().optional(),
  bio_extended: z.string().trim().max(4000).nullable().optional(),
  languages: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
  certifications: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  submit_for_verification: z.boolean().optional(),
})

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const queryParams = listDoctorsQuerySchema.parse({
      specialization: searchParams.get("specialization") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    })

    const supabase = await createClient()
    let query = supabase
      .from("public_doctor_profiles")
      .select("*")
      .order("rating", { ascending: false })

    if (queryParams.specialization && queryParams.specialization !== "all") {
      query = query.eq("specialization", queryParams.specialization)
    }

    const { data, error } = await query
    if (error) {
      throw new Error(error.message)
    }

    let doctors = data ?? []
    if (queryParams.search) {
      const term = queryParams.search.toLowerCase()
      doctors = doctors.filter((doc) => {
        const fullName = `${doc.first_name ?? ""} ${doc.last_name ?? ""}`.toLowerCase()
        const spec = String(doc.specialization ?? "").toLowerCase()
        return fullName.includes(term) || spec.includes(term)
      })
    }

    const total = doctors.length
    const from = (queryParams.page - 1) * queryParams.limit
    const paged = doctors.slice(from, from + queryParams.limit)

    return NextResponse.json({
      doctors: paged,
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
    const { supabase, user, role } = await requireApiUser()
    if (role !== "doctor") {
      throw new ApiError(403, "Only doctor accounts can submit a doctor profile")
    }

    const body = doctorProfileBodySchema.parse(await request.json())
    const nowIso = new Date().toISOString()

    const payload: Record<string, unknown> = {
      id: user.id,
      user_id: user.id,
      specialization: body.specialization,
      license_number: body.license_number,
      experience_years: body.experience_years ?? null,
      consultation_fee_birr: body.consultation_fee_birr ?? null,
      qualification: body.qualification ?? null,
      bio_extended: body.bio_extended ?? null,
      updated_at: nowIso,
    }

    if (body.languages !== undefined) payload.languages = body.languages
    if (body.certifications !== undefined) payload.certifications = body.certifications
    if (body.submit_for_verification) {
      payload.verification_status = "pending"
      payload.submitted_for_verification_at = nowIso
    }

    const { data, error } = await supabase
      .from("doctors")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single()

    if (error) {
      throw new ApiError(400, error.message)
    }

    return NextResponse.json({ doctor: data }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
