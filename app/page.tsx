import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { CalendarCheck, FileHeart, Lock, Pill, Stethoscope, Video } from "lucide-react"
import { MarketingShell } from "@/components/marketing-shell"
import { TelehealthHeroIllustration } from "@/components/illustrations"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default async function LandingPage() {
  const t = await getTranslations("landing")
  const tCommon = await getTranslations("common")

  const pillars = [
    { icon: Stethoscope, title: t("pillarVerifiedTitle"), desc: t("pillarVerifiedDesc") },
    { icon: CalendarCheck, title: t("pillarBookingTitle"), desc: t("pillarBookingDesc") },
    { icon: Video, title: t("pillarModesTitle"), desc: t("pillarModesDesc") },
    { icon: Lock, title: t("pillarPrivacyTitle"), desc: t("pillarPrivacyDesc") },
    { icon: Pill, title: t("pillarPrescriptionsTitle"), desc: t("pillarPrescriptionsDesc") },
    { icon: FileHeart, title: t("pillarRecordsTitle"), desc: t("pillarRecordsDesc") },
  ]

  return (
    <MarketingShell>
      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
          <div className="space-y-6">
            <Badge variant="gold">
              {tCommon("brandSubtitle")} • {t("heroBadge")}
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-tight">
              {t("heroTitle")}
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">{t("heroSubtitle")}</p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button asChild size="lg" variant="secondary">
                <Link href="/auth/sign-up">{t("bookCta")}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/auth/sign-up?type=doctor">{t("doctorCta")}</Link>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">{t("heroFootnote")}</p>
          </div>

          <div className="max-w-lg mx-auto w-full">
            <TelehealthHeroIllustration alt={t("illustrationAlt")} />
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 md:pb-24">
        <div className="space-y-2 mb-8">
          <h2>{t("pillarsTitle")}</h2>
          <p className="text-muted-foreground max-w-2xl">{t("pillarsSubtitle")}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {pillars.map((pillar) => {
            const Icon = pillar.icon
            return (
              <Card key={pillar.title} interactive>
                <CardHeader className="pb-0">
                  <div className="size-11 rounded-xl bg-accent text-accent-foreground flex items-center justify-center mb-2">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <CardTitle>{pillar.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{pillar.desc}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>
    </MarketingShell>
  )
}
