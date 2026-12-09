import type React from "react"
import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { PhoneCall, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TibebBorder } from "@/components/illustrations"
import { MarketingMobileNav } from "@/components/marketing-mobile-nav"
import { LanguageSwitcher } from "@/components/language-switcher"
import { ThemeToggle } from "@/components/theme-toggle"

export async function MarketingShell({ children }: { children: React.ReactNode }) {
  const tCommon = await getTranslations("common")
  const tNav = await getTranslations("nav")
  const tLanding = await getTranslations("landing")

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:text-primary-foreground"
      >
        {tCommon("skipToContent")}
      </a>

      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border relative">
        <TibebBorder />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-h-11 rounded-lg pr-2 shrink-0">
            <div className="size-9 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold text-lg">
              T
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-foreground block leading-none">
                {tCommon("brandName")}
              </span>
              <span className="text-xs text-muted-foreground">{tCommon("brandSubtitle")}</span>
            </div>
          </Link>

          <nav aria-label={tNav("marketingLabel")} className="hidden md:flex items-center gap-5">
            <Link
              href="/doctors"
              className="text-sm font-medium text-muted-foreground hover:text-primary min-h-11 inline-flex items-center"
            >
              {tNav("findDoctors")}
            </Link>
            <Link
              href="/health-articles"
              className="text-sm font-medium text-muted-foreground hover:text-primary min-h-11 inline-flex items-center"
            >
              {tNav("healthArticles")}
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button asChild variant="ghost">
              <Link href="/auth/login">{tNav("signIn")}</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/auth/sign-up">{tNav("getStarted")}</Link>
            </Button>
          </div>

          <MarketingMobileNav />
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border bg-card mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid gap-8 md:grid-cols-3">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="size-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold">
                T
              </div>
              <span className="text-lg font-bold text-foreground">{tCommon("brandName")}</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{tLanding("footerTagline")}</p>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
              {tLanding("footerPlatform")}
            </h2>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>
                <Link href="/doctors" className="hover:text-primary inline-flex items-center min-h-11">
                  {tLanding("footerBrowseDoctors")}
                </Link>
              </li>
              <li>
                <Link href="/health-articles" className="hover:text-primary inline-flex items-center min-h-11">
                  {tLanding("footerHealthEducation")}
                </Link>
              </li>
              <li>
                <Link href="/auth/sign-up?type=doctor" className="hover:text-primary inline-flex items-center min-h-11">
                  {tLanding("footerJoinDoctor")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
              {tLanding("footerSupport")}
            </h2>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <PhoneCall className="size-4 text-secondary shrink-0" aria-hidden="true" />
              {tLanding("footerPhone")}
            </p>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary shrink-0" aria-hidden="true" />
              {tLanding("footerSecurity")}
            </p>
          </div>
        </div>
        <div className="border-t border-border py-4 px-4 text-center text-xs text-muted-foreground">
          {tLanding("footerCopyright", { year: new Date().getFullYear() })}
        </div>
        <TibebBorder />
      </footer>
    </div>
  )
}
