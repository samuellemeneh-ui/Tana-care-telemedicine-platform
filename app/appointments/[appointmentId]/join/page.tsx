"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { Calendar, Clock, MessageSquare, Phone, Video } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, getInitials } from "@/components/ui/avatar"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { formatAppointmentDate, formatAppointmentTime } from "@/lib/format"
import { updateAppointmentStatusAction } from "@/lib/api/appointments-actions"

interface JoinAppointment {
  id: string
  patient_id: string
  doctor_id: string
  appointment_date: string
  start_time: string
  end_time: string
  scheduled_start_utc?: string | null
  scheduled_end_utc?: string | null
  status: string
  appointment_type: string
  counterpart_name: string
  viewer_is_doctor: boolean
}

export default function JoinConsultationPage() {
  const params = useParams()
  const router = useRouter()
  const locale = useLocale()
  const appointmentId = params.appointmentId as string

  const t = useTranslations("consultation")
  const tCommon = useTranslations("common")
  const tAppt = useTranslations("appointments")
  const tStatuses = useTranslations("statuses")
  const tErrors = useTranslations("errors")

  const [appointment, setAppointment] = useState<JoinAppointment | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    const loadAppointment = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          router.push("/auth/login")
          return
        }

        const { data: apptData, error } = await supabase
          .from("appointments")
          .select("*")
          .eq("id", appointmentId)
          .maybeSingle()

        if (error) throw error

        if (apptData) {
          const isDoctor = apptData.doctor_id === user.id
          let counterpartName = ""

          if (isDoctor) {
            const { data: patientUser } = await supabase
              .from("users")
              .select("first_name,last_name")
              .eq("id", apptData.patient_id)
              .maybeSingle()
            counterpartName =
              [patientUser?.first_name, patientUser?.last_name].filter(Boolean).join(" ") || tAppt("rolePatient")
          } else {
            const { data: docProfile } = await supabase
              .from("appointment_doctor_profiles")
              .select("first_name,last_name")
              .eq("id", apptData.doctor_id)
              .maybeSingle()
            counterpartName =
              [docProfile?.first_name, docProfile?.last_name].filter(Boolean).join(" ") || tAppt("roleDoctor")
          }

          setAppointment({
            ...apptData,
            counterpart_name: counterpartName,
            viewer_is_doctor: isDoctor,
          })
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : tErrors("loadConsultationFailed"))
      } finally {
        setIsLoading(false)
      }
    }

    void loadAppointment()
  }, [appointmentId, router, tAppt, tErrors])

  const handleEndConsultation = async () => {
    if (!appointment) return
    setIsUpdating(true)
    try {
      await updateAppointmentStatusAction(appointment.id, "completed")
      setAppointment({ ...appointment, status: "completed" })
      toast.success(tAppt("statusUpdatedToast", { status: tStatuses("completed") }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setIsUpdating(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    )
  }

  if (loadError) {
    return <ErrorState title={t("loadErrorTitle")} message={loadError} />
  }

  if (!appointment) {
    return (
      <EmptyState
        icon={Video}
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

  const now = new Date()
  const apptStart = appointment.scheduled_start_utc
    ? new Date(appointment.scheduled_start_utc)
    : new Date(`${appointment.appointment_date}T${appointment.start_time}+03:00`)
  const apptEnd = appointment.scheduled_end_utc
    ? new Date(appointment.scheduled_end_utc)
    : new Date(`${appointment.appointment_date}T${appointment.end_time}+03:00`)
  const isActive =
    appointment.status !== "completed" &&
    appointment.status !== "cancelled" &&
    now >= apptStart &&
    now <= apptEnd
  const isPast = appointment.status === "completed" || now > apptEnd

  const typeKeys = ["video", "audio", "chat"] as const
  const typeLabel = (typeKeys as readonly string[]).includes(appointment.appointment_type)
    ? tAppt(`types.${appointment.appointment_type as (typeof typeKeys)[number]}`)
    : appointment.appointment_type

  const formattedDate = formatAppointmentDate(
    appointment.appointment_date,
    locale,
    appointment.scheduled_start_utc,
  )
  const formattedStart = formatAppointmentTime(
    appointment.appointment_date,
    appointment.start_time,
    locale,
    appointment.scheduled_start_utc,
  )
  const formattedEnd = formatAppointmentTime(
    appointment.appointment_date,
    appointment.end_time,
    locale,
    appointment.scheduled_end_utc,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={t("visitWith", { type: typeLabel, doctor: appointment.counterpart_name })}
        backHref="/dashboard/appointments"
        backLabel={tCommon("backToAppointments")}
        actions={
          <Badge variant={isActive ? "ongoing" : isPast ? "completed" : "pending"}>
            {isActive ? tStatuses("live") : isPast ? tStatuses("ended") : tStatuses("scheduled")}
          </Badge>
        }
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Avatar size="md">
                <AvatarFallback>{getInitials(appointment.counterpart_name)}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle>{appointment.counterpart_name}</CardTitle>
                <CardDescription>{t("typeSuffix", { type: typeLabel })}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted rounded-xl p-8 flex flex-col items-center justify-center min-h-80 text-center gap-4 border border-border">
              <div className="size-16 rounded-full bg-card border border-border flex items-center justify-center text-secondary">
                {appointment.appointment_type === "audio" ? (
                  <Phone className="size-8" aria-hidden="true" />
                ) : appointment.appointment_type === "chat" ? (
                  <MessageSquare className="size-8" aria-hidden="true" />
                ) : (
                  <Video className="size-8" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-1.5 max-w-md">
                <p className="text-lg font-semibold text-foreground">
                  {isActive
                    ? t("connectedWith", { doctor: appointment.counterpart_name })
                    : isPast
                      ? t("endedTitle")
                      : t("startsAt", { time: formattedStart })}
                </p>
                <p className="text-sm text-muted-foreground">{isPast ? t("endedHelp") : t("pendingHelp")}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2.5 p-3 rounded-lg bg-muted/50">
                <Calendar className="size-4 text-primary" aria-hidden="true" />
                <span>{formattedDate}</span>
              </div>
              <div className="flex items-center gap-2.5 p-3 rounded-lg bg-muted/50">
                <Clock className="size-4 text-primary" aria-hidden="true" />
                <span>
                  {formattedStart} - {formattedEnd}
                </span>
              </div>
            </div>

            {isActive && (
              <div className="flex flex-wrap gap-3 pt-2 border-t border-border">
                {appointment.appointment_type !== "chat" && (
                  <Button variant="outline" disabled className="flex-1">
                    {appointment.appointment_type === "video" ? t("enableCamera") : t("enableMicrophone")}
                  </Button>
                )}
                {appointment.viewer_is_doctor && (
                  <Button
                    variant="destructive"
                    className="flex-1"
                    isLoading={isUpdating}
                    onClick={() => void handleEndConsultation()}
                  >
                    {t("endConsultation")}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="size-5 text-secondary" aria-hidden="true" />
              {t("chatTitle")}
            </CardTitle>
            <CardDescription>{t("chatDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              {isActive ? t("chatActiveNote") : t("chatPendingNote")}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
