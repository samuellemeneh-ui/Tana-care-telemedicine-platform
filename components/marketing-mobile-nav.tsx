"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LanguageSwitcher } from "@/components/language-switcher"
import { ThemeToggle } from "@/components/theme-toggle"

export function MarketingMobileNav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const tCommon = useTranslations("common")
  const tNav = useTranslations("nav")

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="md:hidden"
        aria-label={menuOpen ? tCommon("closeMenu") : tCommon("openMenu")}
        aria-expanded={menuOpen}
        aria-controls="marketing-mobile-drawer"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
      </Button>

      {menuOpen && (
        <div
          id="marketing-mobile-drawer"
          className="md:hidden absolute left-0 right-0 top-full border-t border-b border-border bg-card px-4 py-4 space-y-3 shadow-md"
        >
          <Link
            href="/doctors"
            onClick={() => setMenuOpen(false)}
            className="flex items-center min-h-11 px-3 rounded-lg text-base font-medium hover:bg-muted"
          >
            {tNav("findDoctors")}
          </Link>
          <Link
            href="/health-articles"
            onClick={() => setMenuOpen(false)}
            className="flex items-center min-h-11 px-3 rounded-lg text-base font-medium hover:bg-muted"
          >
            {tNav("healthArticles")}
          </Link>
          <div className="pt-2 border-t border-border flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <div className="pt-1 flex flex-col gap-2">
            <Button asChild variant="outline" className="w-full">
              <Link href="/auth/login" onClick={() => setMenuOpen(false)}>
                {tNav("signIn")}
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full">
              <Link href="/auth/sign-up" onClick={() => setMenuOpen(false)}>
                {tNav("getStarted")}
              </Link>
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
