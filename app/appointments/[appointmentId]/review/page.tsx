"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Star } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/ui/form-field"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"

interface ReviewAppointment {
  id: string
  doctor_id: string
  doctor_name: string
}

export default function ReviewPage() {
  const params = useParams()
  const router = useRouter()
  const appointmentId = params.appointmentId as string

  const t = useTranslations("review")
  const tCommon = useTranslations("common")
  const tAppt = useTranslations("appointments")
  const tErrors = useTranslations("errors")

  const [appointment, setAppointment] = useState<ReviewAppointment | null>(null)
  const [rating, setRating] = useState("5")
  const [comment, setComment] = useState("")
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState("")
  const [isSuccessMessage, setIsSuccessMessage] = useState(false)

  useEffect(() => {
    const loadAppointment = async () => {
      try {
        const supabase = createClient()

        const { data: apptData, error } = await supabase
          .from("appointments")
          .select("id,doctor_id")
          .eq("id", appointmentId)
          .maybeSingle()

        if (error) throw error

        if (apptData) {
          const { data: docProfile } = await supabase
            .from("appointment_doctor_profiles")
            .select("first_name,last_name")
            .eq("id", apptData.doctor_id)
            .maybeSingle()

          setAppointment({
            id: apptData.id,
            doctor_id: apptData.doctor_id,
            doctor_name: [docProfile?.first_name, docProfile?.last_name].filter(Boolean).join(" ") || "",
          })
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : tErrors("loadReviewFailed"))
      } finally {
        setIsLoading(false)
      }
    }

    void loadAppointment()
  }, [appointmentId, tErrors])

  const handleSubmit = async () => {
    setIsSubmitting(true)
    setMessage("")
    setIsSuccessMessage(false)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user || !appointment) throw new Error(tErrors("invalidSession"))

      const { error } = await supabase.from("reviews").insert({
        appointment_id: appointmentId,
        patient_id: user.id,
        doctor_id: appointment.doctor_id,
        rating: Number.parseInt(rating, 10),
        comment,
        is_anonymous: isAnonymous,
      })

      if (error) throw error

      const successMsg = t("submitted")
      toast.success(successMsg)
      setIsSuccessMessage(true)
      setMessage(successMsg)
      setTimeout(() => {
        router.push("/dashboard/appointments")
      }, 1500)
    } catch (error) {
      const msg = error instanceof Error ? error.message : tErrors("submitReviewFailed")
      setIsSuccessMessage(false)
      setMessage(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  if (loadError) {
    return <ErrorState title={t("loadErrorTitle")} message={loadError} />
  }

  if (!appointment) {
    return (
      <EmptyState
        icon={Star}
        title={t("notFoundTitle")}
        description={t("notFoundDesc")}
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard/appointments">{tCommon("backToAppointments")}</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description", { doctor: appointment.doctor_name || tAppt("roleDoctor") })}
        backHref="/dashboard/appointments"
        backLabel={tCommon("backToAppointments")}
      />

      <Card>
        <CardHeader>
          <CardTitle>{t("cardTitle")}</CardTitle>
          <CardDescription>{t("cardDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormField id="rating-select" label={t("ratingLabel")}>
            <Select value={rating} onValueChange={setRating}>
              <SelectTrigger id="rating-select" disabled={isSubmitting}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">{t("rating5")}</SelectItem>
                <SelectItem value="4">{t("rating4")}</SelectItem>
                <SelectItem value="3">{t("rating3")}</SelectItem>
                <SelectItem value="2">{t("rating2")}</SelectItem>
                <SelectItem value="1">{t("rating1")}</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          <Textarea
            id="review-comment"
            label={t("commentLabel")}
            rows={5}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("commentPlaceholder")}
            disabled={isSubmitting}
          />

          <div className="flex items-center gap-3 min-h-11">
            <Checkbox
              id="anonymous"
              checked={isAnonymous}
              onCheckedChange={(checked) => setIsAnonymous(checked === true)}
              disabled={isSubmitting}
            />
            <Label htmlFor="anonymous" className="cursor-pointer">
              {t("anonymousLabel")}
            </Label>
          </div>

          {message && (
            <div
              role="alert"
              className={`p-3 rounded-lg border text-sm ${
                isSuccessMessage
                  ? "bg-success-surface border-status-completed-border text-success-foreground"
                  : "bg-destructive-surface border-status-cancelled-border text-destructive"
              }`}
            >
              {message}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => void handleSubmit()}
              isLoading={isSubmitting}
              loadingText={tCommon("submitting")}
              variant="secondary"
              className="flex-1"
            >
              {t("submitButton")}
            </Button>
            <Button variant="outline" onClick={() => router.back()} disabled={isSubmitting} className="flex-1">
              {tCommon("cancel")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
