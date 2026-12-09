"use client"

import type React from "react"
import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/ui/form-field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

type SignupRole = "patient" | "doctor"

function SignUpForm() {
  const t = useTranslations("auth")
  const tCommon = useTranslations("common")
  const tValidation = useTranslations("validation")
  const tErrors = useTranslations("errors")
  const locale = useLocale()
  const router = useRouter()
  const searchParams = useSearchParams()
  const typeParam = searchParams.get("type")
  const initialRole: SignupRole = typeParam === "doctor" ? "doctor" : "patient"

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [userType, setUserType] = useState<SignupRole>(initialRole)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    if (password !== repeatPassword) {
      setError(tValidation("passwordsDoNotMatch"))
      setIsLoading(false)
      return
    }

    if (password.length < 8) {
      setError(tValidation("passwordMinLength"))
      setIsLoading(false)
      return
    }

    const safeRole: SignupRole = userType === "doctor" ? "doctor" : "patient"

    const baseRedirect = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL?.replace(/\/$/, "")
    const emailRedirectTo = baseRedirect
      ? baseRedirect.endsWith("/auth/callback")
        ? baseRedirect
        : `${baseRedirect}/auth/callback`
      : `${window.location.origin}/auth/callback`

    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo,
          data: {
            user_type: safeRole,
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            preferred_language: locale,
          },
        },
      })

      if (signUpError) throw signUpError
      router.push("/auth/sign-up-success")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tErrors("signUpFailed"))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-14">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{t("signUpTitle")}</CardTitle>
          <CardDescription>{t("signUpDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="firstName"
                label={t("firstNameLabel")}
                placeholder={t("firstNamePlaceholder")}
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={isLoading}
              />
              <Input
                id="lastName"
                label={t("lastNameLabel")}
                placeholder={t("lastNamePlaceholder")}
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <FormField id="userType" label={t("accountTypeLabel")} required>
              <Select
                value={userType}
                onValueChange={(value) => setUserType(value === "doctor" ? "doctor" : "patient")}
              >
                <SelectTrigger id="userType" disabled={isLoading}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="patient">{t("rolePatient")}</SelectItem>
                  <SelectItem value="doctor">{t("roleDoctor")}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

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
              placeholder={t("passwordPlaceholder")}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />

            <Input
              id="repeatPassword"
              label={t("confirmPasswordLabel")}
              type="password"
              required
              value={repeatPassword}
              onChange={(e) => setRepeatPassword(e.target.value)}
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
              loadingText={tCommon("creating")}
            >
              {t("createAccountButton")}
            </Button>

            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">{t("alreadyHaveAccount")}</span>
              </div>
            </div>

            <Button asChild type="button" variant="outline" className="w-full">
              <Link href="/auth/login">{t("signInButton")}</Link>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-16">
          <Skeleton className="h-[32rem] w-full rounded-xl" />
        </div>
      }
    >
      <SignUpForm />
    </Suspense>
  )
}
