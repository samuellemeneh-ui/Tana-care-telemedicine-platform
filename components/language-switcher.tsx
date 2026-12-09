"use client"

import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "@/components/ui/sonner"
import { LOCALES, LOCALE_CONFIG, type Locale } from "@/i18n/config"
import { persistLanguagePreference } from "@/lib/preferences"

export function LanguageSwitcher({ userId }: { userId?: string | null }) {
  const t = useTranslations("language")
  const locale = useLocale() as Locale
  const router = useRouter()

  const activeConfig = LOCALE_CONFIG[locale] ?? LOCALE_CONFIG.en

  const handleSelect = async (nextLocale: Locale) => {
    try {
      await persistLanguagePreference(nextLocale, userId)
      router.refresh()
      toast.success(t("savedToast", { language: LOCALE_CONFIG[nextLocale].nativeName }))
    } catch {
      toast.error(t("saveError"))
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="px-3 gap-2"
          aria-label={t("switcherAria")}
          data-testid="language-switcher"
        >
          <Globe className="size-4 shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium">{activeConfig.nativeName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((code) => (
          <DropdownMenuItem
            key={code}
            selected={locale === code}
            data-testid={`language-option-${code}`}
            onSelect={() => void handleSelect(code)}
          >
            <span>{LOCALE_CONFIG[code].nativeName}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
