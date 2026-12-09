import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  LOCALE_COOKIE,
  isValidLocale,
  isValidTheme,
  resolveEffectiveLocale,
  resolveLocaleFromAcceptLanguage,
} from "@/i18n/config"
import {
  ADDIS_ABABA_TIMEZONE,
  formatAppointmentDate,
  formatAppointmentTime,
  formatEtbCurrency,
  formatNumber,
} from "@/lib/format"

const mockEq = vi.fn().mockResolvedValue({ error: null })
const mockUpdate = vi.fn(() => ({ eq: mockEq }))
const mockFrom = vi.fn(() => ({ update: mockUpdate }))

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: mockFrom,
  }),
}))

import { persistLanguagePreference, persistThemePreference, readLocaleCookie, writeLocaleCookie } from "@/lib/preferences"

describe("Locale and Theme config resolution", () => {
  it("validates supported locales and themes", () => {
    expect(isValidLocale("en")).toBe(true)
    expect(isValidLocale("am")).toBe(true)
    expect(isValidLocale("om")).toBe(true)
    expect(isValidLocale("fr")).toBe(false)

    expect(isValidTheme("light")).toBe(true)
    expect(isValidTheme("dark")).toBe(true)
    expect(isValidTheme("system")).toBe(true)
    expect(isValidTheme("sepia")).toBe(false)
  })

  it("parses Accept-Language header in priority order", () => {
    expect(resolveLocaleFromAcceptLanguage("am-ET,am;q=0.9,en;q=0.8")).toBe("am")
    expect(resolveLocaleFromAcceptLanguage("om-ET,en;q=0.7")).toBe("om")
    expect(resolveLocaleFromAcceptLanguage("fr-FR,de;q=0.8")).toBe("en")
    expect(resolveLocaleFromAcceptLanguage(null)).toBe("en")
  })

  it("resolves effective locale in order: cookie -> profile -> Accept-Language -> en", () => {
    expect(
      resolveEffectiveLocale({ cookieLocale: "om", profileLocale: "am", acceptLanguage: "en-US" }),
    ).toBe("om")
    expect(
      resolveEffectiveLocale({ cookieLocale: "invalid", profileLocale: "am", acceptLanguage: "en-US" }),
    ).toBe("am")
    expect(
      resolveEffectiveLocale({ cookieLocale: null, profileLocale: null, acceptLanguage: "om-ET,en;q=0.5" }),
    ).toBe("om")
    expect(resolveEffectiveLocale({})).toBe("en")
  })
})

describe("Language and theme persistence", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const fakeDoc: { cookie: string } = { cookie: "" }
    vi.stubGlobal("document", fakeDoc)
  })

  it("writes and reads locale cookie cleanly", () => {
    writeLocaleCookie("am")
    expect(globalThis.document.cookie).toContain(`${LOCALE_COOKIE}=am`)
    expect(readLocaleCookie()).toBe("am")
  })

  it("persists language preference to public.users when signed in", async () => {
    await persistLanguagePreference("om", "user-123")
    expect(readLocaleCookie()).toBe("om")
    expect(mockFrom).toHaveBeenCalledWith("users")
    expect(mockUpdate).toHaveBeenCalledWith({ preferred_language: "om" })
    expect(mockEq).toHaveBeenCalledWith("id", "user-123")
  })

  it("skips DB update when signed out", async () => {
    await persistLanguagePreference("am", null)
    expect(readLocaleCookie()).toBe("am")
    expect(mockFrom).not.toHaveBeenCalled()
  })

  it("persists theme preference to public.users when signed in", async () => {
    await persistThemePreference("dark", "user-123")
    expect(mockFrom).toHaveBeenCalledWith("users")
    expect(mockUpdate).toHaveBeenCalledWith({ preferred_theme: "dark" })
    expect(mockEq).toHaveBeenCalledWith("id", "user-123")
  })
})

describe("Intl formatting for ETB and Africa/Addis_Ababa", () => {
  it("formats ETB currency and numbers using Intl", () => {
    expect(formatEtbCurrency(500, "en")).toContain("500")
    expect(formatEtbCurrency(500, "am")).toContain("500")
    expect(formatEtbCurrency(500, "om")).toContain("500")
    expect(formatNumber(1250, "en")).toBe("1,250")
  })

  it("formats dates and times in Africa/Addis_Ababa timezone", () => {
    expect(ADDIS_ABABA_TIMEZONE).toBe("Africa/Addis_Ababa")
    const dateStr = formatAppointmentDate("2026-12-10", "en")
    expect(dateStr).toContain("2026")
    const timeStr = formatAppointmentTime("2026-12-10", "14:30", "en")
    expect(timeStr.length).toBeGreaterThan(2)
  })
})
