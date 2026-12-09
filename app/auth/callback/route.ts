import { createClient } from "@/lib/supabase/server"
import { NextResponse, type NextRequest } from "next/server"
import type { EmailOtpType } from "@supabase/supabase-js"

function getSafeNextPath(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/dashboard"
  }
  return nextParam
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null
  const errorDescription = searchParams.get("error_description")
  const next = getSafeNextPath(searchParams.get("next"))

  if (errorDescription) {
    const loginUrl = new URL("/auth/login", origin)
    loginUrl.searchParams.set("error", errorDescription)
    return NextResponse.redirect(loginUrl)
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const loginUrl = new URL("/auth/login", origin)
    loginUrl.searchParams.set("error", "Supabase environment variables are not configured.")
    return NextResponse.redirect(loginUrl)
  }

  const supabase = await createClient()

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(next, origin))
    }
    const loginUrl = new URL("/auth/login", origin)
    loginUrl.searchParams.set("error", error.message)
    return NextResponse.redirect(loginUrl)
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    })
    if (!error) {
      return NextResponse.redirect(new URL(next, origin))
    }
    const loginUrl = new URL("/auth/login", origin)
    loginUrl.searchParams.set("error", error.message)
    return NextResponse.redirect(loginUrl)
  }

  const loginUrl = new URL("/auth/login", origin)
  loginUrl.searchParams.set("error", "Missing or invalid confirmation token.")
  return NextResponse.redirect(loginUrl)
}
