import { NextResponse } from "next/server"
import { ZodError } from "zod"
import { createClient } from "@/lib/supabase/server"
import type { UserType } from "@/lib/types"

export class ApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

export async function requireApiUser() {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED")
  }

  const { data: userRow } = await supabase.from("users").select("user_type").eq("id", user.id).maybeSingle()
  const role = (userRow?.user_type ?? "patient") as UserType

  return { supabase, user, role }
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, ...(error.code ? { code: error.code } : {}) },
      { status: error.status },
    )
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message || "Validation error", issues: error.issues },
      { status: 400 },
    )
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 })
  }

  const message = error instanceof Error ? error.message : "Internal server error"
  return NextResponse.json({ error: message }, { status: 500 })
}
