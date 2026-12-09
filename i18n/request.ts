import { cookies, headers } from "next/headers"
import { getRequestConfig } from "next-intl/server"
import { LOCALE_COOKIE, isValidLocale, resolveEffectiveLocale, type Locale } from "@/i18n/config"
import { createClient } from "@/lib/supabase/server"

async function getSignedInProfileLanguage(): Promise<string | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null
  }
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return null
    const { data } = await supabase.from("users").select("preferred_language").eq("id", user.id).maybeSingle()
    return (data?.preferred_language as string | undefined) ?? null
  } catch {
    return null
  }
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies()
  const headerList = await headers()

  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value
  const acceptLanguage = headerList.get("accept-language")

  const profileLocale = isValidLocale(cookieLocale) ? null : await getSignedInProfileLanguage()

  const locale: Locale = resolveEffectiveLocale({
    cookieLocale,
    profileLocale,
    acceptLanguage,
  })

  const messages = (await import(`../messages/${locale}.json`)).default

  return {
    locale,
    messages,
    timeZone: "Africa/Addis_Ababa",
  }
})
