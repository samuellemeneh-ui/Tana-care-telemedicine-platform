import { NextResponse } from "next/server"
import { z } from "zod"
import { ApiError, handleApiError } from "@/lib/api/http"
import { createClient } from "@/lib/supabase/server"

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid article slug")

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params
    if (!slugSchema.safeParse(slug).success) {
      throw new ApiError(400, "Invalid article slug")
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from("health_articles")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle()

    if (error) {
      throw new Error(error.message)
    }

    if (!data) {
      throw new ApiError(404, "Article not found")
    }

    await supabase.rpc("increment_article_view", { p_slug: slug })

    return NextResponse.json({
      article: {
        ...data,
        view_count: (data.view_count ?? 0) + 1,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
