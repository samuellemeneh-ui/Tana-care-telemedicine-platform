"use client"

import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { useTheme } from "next-themes"
import {
  BookOpen,
  Calendar,
  Clock,
  FileHeart,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Stethoscope,
  UserCog,
  X,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback, getInitials } from "@/components/ui/avatar"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { isValidLocale, isValidTheme } from "@/i18n/config"
import { readLocaleCookie, writeLocaleCookie } from "@/lib/preferences"
import { cn } from "@/lib/utils"

export interface AppShellUser {
  id: string
  email: string
  user_type: "patient" | "doctor" | "admin"
  first_name: string | null
  last_name: string | null
  preferred_language?: string | null
  preferred_theme?: string | null
}

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

export function AppShell({
  children,
  allowPublic = false,
}: {
  children: React.ReactNode
  allowPublic?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const { setTheme } = useTheme()

  const tCommon = useTranslations("common")
  const tNav = useTranslations("nav")
  const tDashboard = useTranslations("dashboard")
  const tErrors = useTranslations("errors")

  const [user, setUser] = useState<AppShellUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace("/auth/login")
    router.refresh()
  }

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let active = true

    const loadSessionAndProfile = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user: authUser },
          error: authError,
        } = await supabase.auth.getUser()

        if (!active) return

        if (authError) {
          if (allowPublic) {
            setUser(null)
            return
          }
          setErrorMessage(authError.message || tErrors("verifySessionFailed"))
          return
        }

        if (!authUser) {
          if (allowPublic) {
            setUser(null)
            return
          }
          router.replace(`/auth/login?next=${encodeURIComponent(pathname || "/dashboard")}`)
          return
        }

        const { data: userData, error: profileError } = await supabase
          .from("users")
          .select("id,email,user_type,first_name,last_name,preferred_language,preferred_theme")
          .eq("id", authUser.id)
          .maybeSingle()

        if (!active) return

        if (profileError) {
          setErrorMessage(profileError.message || tErrors("loadProfileFailed"))
          return
        }

        if (!userData) {
          setErrorMessage(tDashboard("profileMissing"))
          return
        }

        const profile = userData as AppShellUser
        setUser(profile)

        // Sync saved preferences when no local override cookie is set
        if (!readLocaleCookie() && isValidLocale(profile.preferred_language) && profile.preferred_language !== locale) {
          writeLocaleCookie(profile.preferred_language)
          router.refresh()
        }

        if (typeof window !== "undefined" && !window.localStorage.getItem("theme") && isValidTheme(profile.preferred_theme)) {
          setTheme(profile.preferred_theme)
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : tErrors("unexpectedProfileError"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadSessionAndProfile()

    return () => {
      active = false
    }
  }, [allowPublic, locale, pathname, reloadKey, router, setTheme, tDashboard, tErrors])

  const getNavItems = (userType: string | null): NavItem[] => {
    if (userType === "doctor") {
      return [
        { href: "/dashboard", label: tNav("dashboard"), icon: LayoutDashboard },
        { href: "/dashboard/appointments", label: tNav("appointments"), icon: Calendar },
        { href: "/dashboard/doctor/availability", label: tNav("availability"), icon: Clock },
        { href: "/dashboard/doctor/profile", label: tNav("profile"), icon: UserCog },
        { href: "/health-articles", label: tNav("articles"), icon: BookOpen },
      ]
    }
    if (userType === "patient") {
      return [
        { href: "/dashboard", label: tNav("dashboard"), icon: LayoutDashboard },
        { href: "/doctors", label: tNav("doctors"), icon: Stethoscope },
        { href: "/dashboard/appointments", label: tNav("appointments"), icon: Calendar },
        { href: "/dashboard/medical-history", label: tNav("medicalHistory"), icon: FileHeart },
        { href: "/health-articles", label: tNav("articles"), icon: BookOpen },
      ]
    }
    if (userType === "admin") {
      return [
        { href: "/dashboard", label: tNav("dashboard"), icon: LayoutDashboard },
        { href: "/admin", label: tNav("admin"), icon: ShieldCheck },
        { href: "/doctors", label: tNav("doctors"), icon: Stethoscope },
        { href: "/health-articles", label: tNav("articles"), icon: BookOpen },
      ]
    }
    return [
      { href: "/doctors", label: tNav("findDoctors"), icon: Stethoscope },
      { href: "/health-articles", label: tNav("healthArticles"), icon: BookOpen },
    ]
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card h-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <div className="hidden md:flex gap-4">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-24" />
            </div>
            <Skeleton className="h-11 w-24" />
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid md:grid-cols-3 gap-6">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        </main>
      </div>
    )
  }

  if (!allowPublic && (errorMessage || !user)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <ErrorState
            title={tDashboard("unableTitle")}
            message={errorMessage || tErrors("profileUnavailable")}
            onRetry={handleRetry}
            retryLabel={tCommon("retry")}
            secondaryAction={
              <Button variant="destructive" onClick={() => void handleSignOut()}>
                {tNav("signOut")}
              </Button>
            }
          />
        </div>
      </div>
    )
  }

  const navItems = getNavItems(user?.user_type ?? null)
  const displayName = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") || user.email : ""
  const bottomNavItems = navItems.slice(0, 4)

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:text-primary-foreground focus:shadow-md"
      >
        {tCommon("skipToContent")}
      </a>

      <header className="border-b border-border sticky top-0 z-40 bg-card/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href={user ? "/dashboard" : "/"}
            className="flex items-center gap-2.5 min-h-11 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pr-2 shrink-0"
          >
            <div className="size-9 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold text-lg">
              T
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">{tCommon("brandName")}</span>
          </Link>

          <nav aria-label={tNav("primaryLabel")} className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 min-h-11 px-3 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-accent text-accent-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/70",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <LanguageSwitcher userId={user?.id} />
            <ThemeToggle userId={user?.id} />
            {user ? (
              <>
                <div className="hidden xl:flex items-center gap-2 pl-1">
                  <Avatar size="sm">
                    <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-foreground max-w-32 truncate">{displayName}</span>
                </div>
                <Button variant="outline" onClick={() => void handleSignOut()}>
                  <LogOut className="size-4" aria-hidden="true" />
                  {tNav("logout")}
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost">
                  <Link href="/auth/login">{tNav("signIn")}</Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/auth/sign-up">{tNav("getStarted")}</Link>
                </Button>
              </>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="lg:hidden"
            aria-label={mobileMenuOpen ? tCommon("closeMenu") : tCommon("openMenu")}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-nav-drawer" className="lg:hidden border-t border-border bg-card px-4 py-4 space-y-3">
            {user && (
              <div className="flex items-center gap-3 px-2 pb-3 border-b border-border">
                <Avatar size="sm">
                  <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user.user_type}</p>
                </div>
              </div>
            )}
            <nav aria-label={tNav("mobileMenuLabel")} className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive =
                  item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 min-h-11 px-3 rounded-lg text-base font-medium transition-colors",
                      isActive
                        ? "bg-accent text-accent-foreground font-semibold"
                        : "text-foreground hover:bg-muted/70",
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
            <div className="pt-2 border-t border-border flex flex-wrap items-center gap-2">
              <LanguageSwitcher userId={user?.id} />
              <ThemeToggle userId={user?.id} />
            </div>
            <div className="pt-1 flex flex-col gap-2">
              {user ? (
                <Button variant="outline" className="w-full justify-start" onClick={() => void handleSignOut()}>
                  <LogOut className="size-4" aria-hidden="true" />
                  {tNav("logout")}
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)}>
                      {tNav("signIn")}
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" className="w-full">
                    <Link href="/auth/sign-up" onClick={() => setMobileMenuOpen(false)}>
                      {tNav("getStarted")}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main
        id="main-content"
        className={cn("flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8", user && "pb-24 md:pb-8")}
      >
        {children}
      </main>

      {user && (
        <nav
          aria-label={tNav("mobileBottomLabel")}
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-sm"
        >
          <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
            {bottomNavItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center min-h-12 rounded-lg px-1 py-1 text-xs font-medium transition-colors",
                    isActive ? "text-primary bg-accent/80 font-semibold" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-5 mb-0.5" aria-hidden="true" />
                  <span className="truncate max-w-full">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}
