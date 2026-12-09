export const LOCALES = ["en", "am", "om"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "en"
export const LOCALE_COOKIE = "tanacare_locale"

export const THEME_OPTIONS = ["light", "dark", "system"] as const
export type ThemePreference = (typeof THEME_OPTIONS)[number]
export const DEFAULT_THEME: ThemePreference = "system"

export interface LocaleDefinition {
  code: Locale
  nativeName: string
  englishName: string
  intlLocale: string
}

export const LOCALE_CONFIG: Record<Locale, LocaleDefinition> = {
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    intlLocale: "en-ET",
  },
  am: {
    code: "am",
    nativeName: "አማርኛ",
    englishName: "Amharic",
    intlLocale: "am-ET",
  },
  om: {
    code: "om",
    nativeName: "Afaan Oromoo",
    englishName: "Afaan Oromo",
    intlLocale: "om-ET",
  },
}

export function isValidLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && (LOCALES as readonly string[]).includes(value))
}

export function isValidTheme(value: string | null | undefined): value is ThemePreference {
  return Boolean(value && (THEME_OPTIONS as readonly string[]).includes(value))
}

export function resolveLocaleFromAcceptLanguage(headerValue: string | null | undefined): Locale {
  if (!headerValue) return DEFAULT_LOCALE
  const candidates = headerValue
    .split(",")
    .map((part) => part.split(";")[0]?.trim().toLowerCase())
    .filter(Boolean)

  for (const tag of candidates) {
    const base = tag.split("-")[0]
    if (isValidLocale(base)) {
      return base
    }
  }
  return DEFAULT_LOCALE
}

export function resolveEffectiveLocale(options: {
  cookieLocale?: string | null
  profileLocale?: string | null
  acceptLanguage?: string | null
}): Locale {
  if (isValidLocale(options.cookieLocale)) return options.cookieLocale
  if (isValidLocale(options.profileLocale)) return options.profileLocale
  return resolveLocaleFromAcceptLanguage(options.acceptLanguage)
}
