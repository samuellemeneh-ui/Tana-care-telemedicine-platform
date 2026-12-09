import { NextResponse } from "next/server"
import { z } from "zod"
import { handleApiError } from "@/lib/api/http"
import { createClient } from "@/lib/supabase/server"

const articlesQuerySchema = z.object({
  category: z.string().trim().min(1).max(100).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const params = articlesQuerySchema.parse({
      category: searchParams.get("category") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    })

    const supabase = await createClient()
    let query = supabase
      .from("health_articles")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false })

    if (params.category && params.category !== "all") {
      query = query.eq("category", params.category)
    }

    const { data, error } = await query
    if (error) {
      throw new Error(error.message)
    }

    let articles = data ?? []
    if (params.search) {
      const term = params.search.toLowerCase()
      articles = articles.filter((a) => {
        const title = String(a.title ?? "").toLowerCase()
        const excerpt = String(a.excerpt ?? "").toLowerCase()
        return title.includes(term) || excerpt.includes(term)
      })
    }

    const total = articles.length
    const from = (params.page - 1) * params.limit
    const paged = articles.slice(from, from + params.limit)

    return NextResponse.json({
      articles: paged,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        pages: Math.max(1, Math.ceil(total / params.limit)),
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
