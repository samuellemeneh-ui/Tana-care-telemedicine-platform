"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { BookOpen, Calendar, Clock, FileHeart, ShieldCheck, Star, Stethoscope, UserCog } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { StatCard } from "@/components/ui/stat-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { SPECIALIZATION_KEY_MAP } from "@/lib/constants"
import { formatEtbCurrency, formatNumber, formatRating } from "@/lib/format"
import type { Doctor, User } from "@/lib/types"

interface DashboardStats {
  profile?: Doctor | null
  totalConsultations?: number | null
  upcomingAppointments?: number | null
}

export default function DashboardPage() {
  const locale = useLocale()
  const t = useTranslations("dashboard")
  const tCommon = useTranslations("common")
  const tErrors = useTranslations("errors")
  const tSpec = useTranslations("specializations")
  const tAuth = useTranslations("auth")

  const [user, setUser] = useState<User | null>(null)
  const [userType, setUserType] = useState<string | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let active = true

    const loadData = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user: authUser },
          error: authError,
        } = await supabase.auth.getUser()

        if (!active) return
        if (authError) throw authError
        if (!authUser) {
          setErrorMessage(tErrors("noActiveSession"))
          return
        }

        const { data: userData, error: userError } = await supabase
          .from("users")
          .select("*")
          .eq("id", authUser.id)
          .maybeSingle()

        if (!active) return
        if (userError) throw userError
        if (!userData) {
          setErrorMessage(t("profileMissing"))
          return
        }

        setUser(userData as User)
        setUserType(userData.user_type)

        if (userData.user_type === "doctor") {
          const { data: doctorData } = await supabase
            .from("doctors")
            .select("*")
            .eq("id", authUser.id)
            .maybeSingle()

          const { count: totalConsultations } = await supabase
            .from("appointments")
            .select("*", { count: "exact", head: true })
            .eq("doctor_id", authUser.id)
            .eq("status", "completed")

          if (active) {
            setStats({
              profile: doctorData as Doctor | null,
              totalConsultations,
            })
          }
        } else if (userData.user_type === "patient") {
          const { count: upcomingAppointments } = await supabase
            .from("appointments")
            .select("*", { count: "exact", head: true })
            .eq("patient_id", authUser.id)
            .eq("status", "scheduled")
            .gte("appointment_date", new Date().toISOString().split("T")[0])

          if (active) {
            setStats({
              upcomingAppointments,
            })
          }
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : tErrors("loadDashboardFailed"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadData()
    return () => {
      active = false
    }
  }, [reloadKey, t, tErrors])

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-5 w-80" />
        </div>
        <div className="grid sm:grid-cols-3 gap-6">
          <StatCard label="" value="" isLoading />
          <StatCard label="" value="" isLoading />
          <StatCard label="" value="" isLoading />
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (errorMessage || !user) {
    return (
      <ErrorState
        title={t("dashboardErrorTitle")}
        message={errorMessage || tErrors("profileUnavailable")}
        onRetry={handleRetry}
      />
    )
  }

  if (userType === "doctor") {
    const rawSpec = stats?.profile?.specialization
    const specKey = rawSpec ? SPECIALIZATION_KEY_MAP[rawSpec] : undefined
    const specLabel = specKey ? tSpec(specKey) : rawSpec || tCommon("notSet")

    return (
      <div className="space-y-8">
        <PageHeader
          title={t("doctorGreeting", { name: user.last_name || user.first_name || "" })}
          description={t("doctorSubtitle")}
          actions={
            <Badge variant={stats?.profile?.is_verified ? "success" : "warning"}>
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {stats?.profile?.is_verified ? t("verifiedDoctorBadge") : t("pendingVerificationBadge")}
            </Badge>
          }
        />

        <div className="grid sm:grid-cols-3 gap-6">
          <StatCard
            label={t("totalConsultations")}
            value={formatNumber(stats?.totalConsultations || 0, locale)}
            helper={t("completedVisitsHelper")}
            icon={Calendar}
            tone="primary"
          />
          <StatCard
            label={t("patientRating")}
            value={`${formatRating(stats?.profile?.rating || 0, locale)}★`}
            helper={t("basedOnReviews")}
            icon={Star}
            tone="gold"
          />
          <StatCard
            label={t("specialization")}
            value={specLabel}
            helper={
              stats?.profile?.consultation_fee_birr
                ? t("feePerVisitHelper", { fee: formatEtbCurrency(stats.profile.consultation_fee_birr, locale) })
                : t("setFeeHelper")
            }
            icon={Stethoscope}
            tone="secondary"
          />
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card interactive>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="size-5 text-secondary" aria-hidden="true" />
                {t("yourAppointmentsTitle")}
              </CardTitle>
              <CardDescription>{t("doctorAppointmentsDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="secondary" className="w-full">
                <Link href="/dashboard/appointments">{t("viewAppointments")}</Link>
              </Button>
            </CardContent>
          </Card>

          <Card interactive>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCog className="size-5 text-primary" aria-hidden="true" />
                {t("doctorProfileTitle")}
              </CardTitle>
              <CardDescription>
                {stats?.profile?.is_verified ? t("doctorProfileVerifiedDesc") : t("doctorProfilePendingDesc")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="/dashboard/doctor/profile">{t("editProfile")}</Link>
              </Button>
            </CardContent>
          </Card>

          <Card interactive>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="size-5 text-secondary" aria-hidden="true" />
                {t("availabilityTitle")}
              </CardTitle>
              <CardDescription>{t("availabilityDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="/dashboard/doctor/availability">{t("manageAvailability")}</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (userType === "admin") {
    return (
      <div className="space-y-6">
        <PageHeader
          title={t("adminTitle")}
          description={t("adminSubtitle", { email: user.email })}
          actions={
            <Button asChild variant="secondary">
              <Link href="/admin" className="gap-2">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {t("openAdminPanel")}
              </Link>
            </Button>
          }
        />
        <Card>
          <CardHeader>
            <CardTitle>{t("adminCardTitle")}</CardTitle>
            <CardDescription>{t("adminCardDesc")}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const upcomingCount = stats?.upcomingAppointments || 0

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("patientGreeting", { name: user.first_name || tAuth("rolePatient") })}
        description={t("patientSubtitle")}
        actions={
          <Button asChild variant="secondary">
            <Link href="/doctors">{t("findDoctorTitle")}</Link>
          </Button>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          label={t("upcomingConsultations")}
          value={formatNumber(upcomingCount, locale)}
          helper={t("scheduledVisitsHelper")}
          icon={Calendar}
          tone="secondary"
        />
        <StatCard
          label={t("accountTypeStat")}
          value={tAuth("rolePatient")}
          helper={user.email}
          icon={ShieldCheck}
          tone="primary"
        />
        <StatCard
          label={t("careModesStat")}
          value={t("careModesValue")}
          helper={t("careModesHelper")}
          icon={Stethoscope}
          tone="gold"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <Card interactive>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="size-5 text-secondary" aria-hidden="true" />
              {t("yourAppointmentsTitle")}
            </CardTitle>
            <CardDescription>{t("upcomingSummary", { count: upcomingCount })}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary">
              <Link href="/dashboard/appointments">{t("viewAppointments")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card interactive>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="size-5 text-primary" aria-hidden="true" />
              {t("findDoctorTitle")}
            </CardTitle>
            <CardDescription>{t("findDoctorDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/doctors">{t("browseDoctors")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card interactive>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileHeart className="size-5 text-secondary" aria-hidden="true" />
              {t("medicalHistoryTitle")}
            </CardTitle>
            <CardDescription>{t("medicalHistoryDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dashboard/medical-history">{t("viewHistory")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card interactive>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="size-5 text-primary" aria-hidden="true" />
              {t("healthResourcesTitle")}
            </CardTitle>
            <CardDescription>{t("healthResourcesDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/health-articles">{t("readArticles")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
