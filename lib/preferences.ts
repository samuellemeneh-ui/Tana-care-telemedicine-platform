import { LOCALE_COOKIE, isValidLocale, isValidTheme, type Locale, type ThemePreference } from "@/i18n/config"
import { createClient } from "@/lib/supabase/client"

export function writeLocaleCookie(locale: Locale): void {
  if (typeof document === "undefined") return
  document.cookie = `${LOCALE_COOKIE}=${encodeURIComponent(locale)}; path=/; max-age=31536000; SameSite=Lax`
}

export function readLocaleCookie(): Locale | null {
  if (typeof document === "undefined") return null
  const prefix = `${LOCALE_COOKIE}=`
  const parts = document.cookie.split(";").map((p) => p.trim())
  const match = parts.find((p) => p.startsWith(prefix))
  if (!match) return null
  const value = decodeURIComponent(match.slice(prefix.length))
  return isValidLocale(value) ? value : null
}

export async function persistLanguagePreference(locale: Locale, userId?: string | null): Promise<void> {
  writeLocaleCookie(locale)
  if (!userId) return

  const supabase = createClient()
  const { error } = await supabase.from("users").update({ preferred_language: locale }).eq("id", userId)
  if (error) {
    throw new Error(error.message)
  }
}

export async function persistThemePreference(theme: ThemePreference, userId?: string | null): Promise<void> {
  if (!isValidTheme(theme)) return
  if (!userId) return

  const supabase = createClient()
  const { error } = await supabase.from("users").update({ preferred_theme: theme }).eq("id", userId)
  if (error) {
    throw new Error(error.message)
  }
}
