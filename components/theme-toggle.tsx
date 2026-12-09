"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { useTranslations } from "next-intl"
import { Monitor, Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "@/components/ui/sonner"
import { THEME_OPTIONS, type ThemePreference } from "@/i18n/config"
import { persistThemePreference } from "@/lib/preferences"

export function ThemeToggle({ userId }: { userId?: string | null }) {
  const t = useTranslations("theme")
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const activeTheme = (mounted ? theme : "system") || "system"
  const isDark = mounted && resolvedTheme === "dark"

  const handleSelect = async (nextTheme: ThemePreference) => {
    setTheme(nextTheme)
    try {
      await persistThemePreference(nextTheme, userId)
      toast.success(t("savedToast", { theme: t(nextTheme) }))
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
          size="icon"
          aria-label={t("toggleAria")}
          data-testid="theme-toggle"
        >
          {isDark ? (
            <Moon className="size-5" aria-hidden="true" />
          ) : (
            <Sun className="size-5" aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {THEME_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option}
            selected={activeTheme === option}
            data-testid={`theme-option-${option}`}
            onSelect={() => void handleSelect(option)}
          >
            {option === "light" && <Sun className="size-4" aria-hidden="true" />}
            {option === "dark" && <Moon className="size-4" aria-hidden="true" />}
            {option === "system" && <Monitor className="size-4" aria-hidden="true" />}
            <span>{t(option)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
