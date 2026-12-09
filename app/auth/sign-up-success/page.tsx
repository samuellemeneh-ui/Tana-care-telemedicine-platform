import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { MailCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function SignUpSuccessPage() {
  const t = await getTranslations("auth")

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <Card>
        <CardHeader className="text-center space-y-3">
          <div className="mx-auto size-12 rounded-full bg-success-surface text-success-foreground flex items-center justify-center">
            <MailCheck className="size-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">{t("signUpSuccessTitle")}</CardTitle>
          <CardDescription>{t("signUpSuccessSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-sm text-muted-foreground leading-relaxed">{t("signUpSuccessBody")}</p>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/auth/login">{t("backToLogin")}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
