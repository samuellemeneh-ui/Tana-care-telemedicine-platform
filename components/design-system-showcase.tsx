"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Calendar, HeartPulse, ShieldCheck, Stethoscope, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, getInitials } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FormField } from "@/components/ui/form-field"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { PageHeader } from "@/components/ui/page-header"
import { StatCard } from "@/components/ui/stat-card"
import { DoctorCard, DoctorCardSkeleton } from "@/components/doctor-card"
import { AppointmentCard, AppointmentCardSkeleton } from "@/components/appointment-card"
import { TelehealthHeroIllustration, TibebBorder } from "@/components/illustrations"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { toast } from "@/components/ui/sonner"

export function DesignSystemShowcase() {
  const t = useTranslations("designSystem")
  const tStatuses = useTranslations("statuses")
  const tSpec = useTranslations("specializations")
  const tLanding = useTranslations("landing")
  const [selectValue, setSelectValue] = useState("Cardiology")

  return (
    <div className="min-h-screen bg-background">
      <TibebBorder />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        <PageHeader
          title={t("title")}
          description={t("description")}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <LanguageSwitcher />
              <ThemeToggle />
              <Button variant="secondary" onClick={() => toast.success(t("toastSuccess"))}>
                {t("testToast")}
              </Button>
            </div>
          }
        />

        <section className="space-y-4">
          <h2>{t("typographyHeading")}</h2>
          <Card>
            <CardContent className="space-y-3">
              <h1>{tLanding("heroTitle")}</h1>
              <h2>{tLanding("pillarsTitle")}</h2>
              <p className="text-base text-muted-foreground">{tLanding("heroSubtitle")}</p>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <h2>{t("buttonsHeading")}</h2>
          <Card>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Button>{tLanding("bookCta")}</Button>
              <Button variant="secondary">{tLanding("doctorCta")}</Button>
              <Button variant="outline">{t("testToast")}</Button>
              <Button isLoading loadingText={t("testToast")}>
                {t("testToast")}
              </Button>
              <Button disabled>{tStatuses("inactive")}</Button>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <h2>{t("badgesHeading")}</h2>
          <Card>
            <CardContent className="flex flex-wrap gap-2.5">
              <Badge variant="pending">{tStatuses("pending")}</Badge>
              <Badge variant="confirmed">{tStatuses("confirmed")}</Badge>
              <Badge variant="scheduled">{tStatuses("scheduled")}</Badge>
              <Badge variant="completed">{tStatuses("completed")}</Badge>
              <Badge variant="cancelled">{tStatuses("cancelled")}</Badge>
              <Badge variant="no-show">{tStatuses("no-show")}</Badge>
              <Badge variant="gold">4.9 ★</Badge>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <h2>{t("avatarsHeading")}</h2>
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <Avatar size="sm">
              <AvatarFallback>{getInitials("Abebe Kebede")}</AvatarFallback>
            </Avatar>
            <Avatar size="md">
              <AvatarFallback>{getInitials("Tigist Hailu")}</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarFallback>{getInitials("Dawit Tadesse")}</AvatarFallback>
            </Avatar>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard label={tStatuses("scheduled")} value={4} helper={tLanding("heroFootnote")} icon={Calendar} tone="primary" />
            <StatCard label={tSpec("cardiology")} value={28} helper={tSpec("pediatrics")} icon={Stethoscope} tone="secondary" />
            <StatCard label={tStatuses("completed")} value="4.9★" helper={t("description")} icon={HeartPulse} tone="gold" />
          </div>
        </section>

        <section className="space-y-4">
          <h2>{t("formsHeading")}</h2>
          <Card>
            <CardHeader>
              <CardTitle>{t("formsHeading")}</CardTitle>
              <CardDescription>{t("description")}</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <Input label={tLanding("footerSupport")} placeholder="+251 911 234 567" />
              <FormField id="ds-spec" label={tSpec("cardiology")}>
                <Select value={selectValue} onValueChange={setSelectValue}>
                  <SelectTrigger id="ds-spec">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cardiology">{tSpec("cardiology")}</SelectItem>
                    <SelectItem value="Pediatrics">{tSpec("pediatrics")}</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <Textarea label={t("description")} placeholder={t("description")} />
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <h2>{t("cardsHeading")}</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <DoctorCard
              doctor={{
                id: "sample-doc",
                first_name: "Selamawit",
                last_name: "Bekele",
                specialization: "Cardiology",
                experience_years: 9,
                consultation_fee_birr: 650,
                rating: 4.9,
                total_consultations: 142,
                languages: ["Amharic", "English"],
              }}
            />
            <AppointmentCard
              appointment={{
                id: "sample-appt",
                appointment_date: "2026-12-10",
                start_time: "10:30",
                end_time: "11:00",
                status: "confirmed",
                appointment_type: "video",
                cost_birr: 650,
                counterpart_name: "Dr. Selamawit Bekele",
                counterpart_roleLabel: tSpec("cardiology"),
              }}
              onCancel={() => toast.info(t("sampleCancelToast"))}
            />
          </div>
        </section>

        <section className="space-y-4">
          <h2>{t("statesHeading")}</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <DoctorCardSkeleton />
            <AppointmentCardSkeleton />
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <EmptyState
              icon={Users}
              title={tStatuses("pending")}
              description={t("description")}
              action={<Button variant="secondary">{t("testToast")}</Button>}
            />
            <ErrorState
              title={t("statesHeading")}
              message={t("description")}
              onRetry={() => toast.success(t("retryToast"))}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-secondary" aria-hidden="true" />
                {t("landingIllustrationTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="max-w-md">
              <TelehealthHeroIllustration alt={tLanding("illustrationAlt")} />
            </CardContent>
          </Card>
          <div className="flex gap-3">
            <Skeleton className="h-11 w-32" />
            <Skeleton className="h-11 w-48" />
          </div>
        </section>
      </main>
    </div>
  )
}
