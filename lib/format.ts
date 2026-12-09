import { LOCALE_CONFIG, isValidLocale, type Locale } from "@/i18n/config"

export const ADDIS_ABABA_TIMEZONE = "Africa/Addis_Ababa"

function getIntlLocale(locale: string): string {
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en"
  return LOCALE_CONFIG[safeLocale].intlLocale
}

export function formatEtbCurrency(amount: number | null | undefined, locale: string): string {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0
  return new Intl.NumberFormat(getIntlLocale(locale), {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 0,
  }).format(safeAmount)
}

export function formatNumber(value: number | null | undefined, locale: string): string {
  const safeNumber = Number.isFinite(Number(value)) ? Number(value) : 0
  return new Intl.NumberFormat(getIntlLocale(locale)).format(safeNumber)
}

export function formatRating(value: number | null | undefined, locale: string): string {
  const safeNumber = Number.isFinite(Number(value)) ? Number(value) : 0
  return new Intl.NumberFormat(getIntlLocale(locale), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(safeNumber)
}

export function formatAppointmentDate(dateIso: string, locale: string, utcIso?: string | null): string {
  const parsed = utcIso ? new Date(utcIso) : new Date(`${dateIso}T00:00:00+03:00`)
  if (Number.isNaN(parsed.getTime())) return dateIso
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: ADDIS_ABABA_TIMEZONE,
  }).format(parsed)
}

export function formatAppointmentTime(
  dateIso: string,
  timeStr: string,
  locale: string,
  utcIso?: string | null,
): string {
  const parsed = utcIso ? new Date(utcIso) : new Date(`${dateIso}T${timeStr.slice(0, 5)}:00+03:00`)
  if (Number.isNaN(parsed.getTime())) return timeStr
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: ADDIS_ABABA_TIMEZONE,
  }).format(parsed)
}

export function formatDateTimeAddis(date: Date | string, locale: string): string {
  const parsed = typeof date === "string" ? new Date(date) : date
  if (Number.isNaN(parsed.getTime())) return String(date)
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: ADDIS_ABABA_TIMEZONE,
  }).format(parsed)
}
