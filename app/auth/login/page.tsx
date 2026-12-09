"use client"

import type React from "react"
import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useTheme } from "next-themes"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { isValidLocale, isValidTheme } from "@/i18n/config"
import { writeLocaleCookie } from "@/lib/preferences"

function getSafeNextPath(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/dashboard"
  }
  return nextParam
}

function LoginForm() {
  const t = useTranslations("auth")
  const tErrors = useTranslations("errors")
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setTheme } = useTheme()
  const urlError = searchParams.get("error")
  const nextPath = getSafeNextPath(searchParams.get("next"))

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(urlError)
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) throw signInError

      if (data.user) {
        const { data: prefs } = await supabase
          .from("users")
          .select("preferred_language,preferred_theme")
          .eq("id", data.user.id)
          .maybeSingle()

        if (isValidLocale(prefs?.preferred_language)) {
          writeLocaleCookie(prefs.preferred_language)
        }
        if (isValidTheme(prefs?.preferred_theme)) {
          setTheme(prefs.preferred_theme)
        }

        router.push(nextPath)
        router.refresh()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tErrors("loginFailed"))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{t("loginTitle")}</CardTitle>
          <CardDescription>{t("loginDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              id="email"
              label={t("emailLabel")}
              type="email"
              placeholder={t("emailPlaceholder")}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />

            <Input
              id="password"
              label={t("passwordLabel")}
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-destructive-surface border border-status-cancelled-border text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              isLoading={isLoading}
              loadingText={t("signingIn")}
            >
              {t("signInButton")}
            </Button>

            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">{t("newToPlatform")}</span>
              </div>
            </div>

            <Button asChild type="button" variant="outline" className="w-full">
              <Link href="/auth/sign-up">{t("createAccountButton")}</Link>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-16">
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
