"use server"

import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import type { UserType } from "@/lib/types"

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error("Authentication required")
  }

  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("user_type")
    .eq("id", user.id)
    .single()

  if (userError || userRow?.user_type !== "admin") {
    throw new Error("Admin access required")
  }

  return { supabase, adminId: user.id }
}

export async function getAdminOverviewAction() {
  const { supabase } = await requireAdmin()

  const [doctorsRes, usersRes, articlesRes, reviewsRes, apptsCountRes] = await Promise.all([
    supabase
      .from("doctors")
      .select("*,users:user_id(first_name,last_name,email)")
      .order("created_at", { ascending: false }),
    supabase
      .from("users")
      .select("id,email,first_name,last_name,user_type,created_at")
      .order("created_at", { ascending: false }),
    supabase.from("health_articles").select("*").order("created_at", { ascending: false }),
    supabase.from("reviews").select("*").order("created_at", { ascending: false }),
    supabase.from("appointments").select("id", { count: "exact", head: true }),
  ])

  if (doctorsRes.error) throw new Error(doctorsRes.error.message)
  if (usersRes.error) throw new Error(usersRes.error.message)
  if (articlesRes.error) throw new Error(articlesRes.error.message)
  if (reviewsRes.error) throw new Error(reviewsRes.error.message)

  return {
    doctors: doctorsRes.data ?? [],
    users: usersRes.data ?? [],
    articles: articlesRes.data ?? [],
    reviews: reviewsRes.data ?? [],
    totalAppointments: apptsCountRes.count ?? 0,
  }
}

export async function verifyDoctorAction(
  doctorId: string,
  decision: "verified" | "rejected",
  notes?: string,
) {
  const parsed = z
    .object({
      doctorId: z.string().uuid(),
      decision: z.enum(["verified", "rejected"]),
      notes: z.string().max(1000).optional(),
    })
    .safeParse({ doctorId, decision, notes })

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid verification input")
  }

  const { supabase } = await requireAdmin()

  const { data, error } = await supabase
    .from("doctors")
    .update({
      is_verified: parsed.data.decision === "verified",
      verification_status: parsed.data.decision,
      verification_notes: parsed.data.notes?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.doctorId)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateUserRoleAction(targetUserId: string, nextRole: UserType) {
  const parsed = z
    .object({
      targetUserId: z.string().uuid(),
      nextRole: z.enum(["patient", "doctor", "admin"]),
    })
    .safeParse({ targetUserId, nextRole })

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid role input")
  }

  const { supabase, adminId } = await requireAdmin()

  if (parsed.data.targetUserId === adminId && parsed.data.nextRole !== "admin") {
    throw new Error("You cannot remove your own admin role")
  }

  const { data, error } = await supabase
    .from("users")
    .update({ user_type: parsed.data.nextRole, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.targetUserId)
    .select("id,email,first_name,last_name,user_type,created_at")
    .single()

  if (error) throw new Error(error.message)
  return data
}

const createArticleSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  category: z.string().trim().min(2),
  excerpt: z.string().trim().min(5).max(500),
  content: z.string().trim().min(10),
  is_published: z.boolean().default(true),
})

export async function createHealthArticleAction(input: z.infer<typeof createArticleSchema>) {
  const parsed = createArticleSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid article input")
  }

  const { supabase, adminId } = await requireAdmin()

  const { data, error } = await supabase
    .from("health_articles")
    .insert({
      title: parsed.data.title,
      slug: parsed.data.slug,
      category: parsed.data.category,
      excerpt: parsed.data.excerpt,
      content: parsed.data.content,
      author_id: adminId,
      is_published: parsed.data.is_published,
      published_at: parsed.data.is_published ? new Date().toISOString() : null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function toggleArticlePublishAction(articleId: string, isPublished: boolean) {
  const { supabase } = await requireAdmin()

  const { data, error } = await supabase
    .from("health_articles")
    .update({
      is_published: isPublished,
      published_at: isPublished ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", articleId)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteArticleAction(articleId: string) {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from("health_articles").delete().eq("id", articleId)
  if (error) throw new Error(error.message)
}

export async function deleteReviewAction(reviewId: string) {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId)
  if (error) throw new Error(error.message)
}
