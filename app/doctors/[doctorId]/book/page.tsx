"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { CalendarX2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/ui/form-field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, getInitials } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { APPOINTMENT_TYPES, SPECIALIZATION_KEY_MAP } from "@/lib/constants"
import { formatAppointmentTime, formatEtbCurrency } from "@/lib/format"
import { getAvailableSlotsAction, createAppointmentAction } from "@/lib/api/appointments-actions"

interface BookableDoctor {
  id: string
  specialization: string | null
  consultation_fee_birr: number | null
  first_name: string | null
  last_name: string | null
}

interface TimeSlot {
  start_time: string
  end_time: string
}

export default function BookAppointmentPage() {
  const params = useParams()
  const router = useRouter()
  const locale = useLocale()
  const doctorId = params.doctorId as string

  const t = useTranslations("doctors")
  const tCommon = useTranslations("common")
  const tSpec = useTranslations("specializations")
  const tAppt = useTranslations("appointments")
  const tValidation = useTranslations("validation")
  const tErrors = useTranslations("errors")

  const [doctor, setDoctor] = useState<BookableDoctor | null>(null)
  const [appointmentDate, setAppointmentDate] = useState("")
  const [appointmentType, setAppointmentType] = useState("video")
  const [selectedSlot, setSelectedSlot] = useState("")
  const [reason, setReason] = useState("")
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([])
  const [isLoadingSlots, setIsLoadingSlots] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isBooking, setIsBooking] = useState(false)
  const [message, setMessage] = useState("")
  const [isSuccessMessage, setIsSuccessMessage] = useState(false)

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          router.push("/auth/login")
          return
        }

        const { data: doctorData, error } = await supabase
          .from("public_doctor_profiles")
          .select("id,specialization,consultation_fee_birr,first_name,last_name")
          .eq("id", doctorId)
          .maybeSingle()

        if (error) throw error
        if (doctorData) {
          setDoctor(doctorData as BookableDoctor)
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : tErrors("loadDoctorDetailsFailed"))
      } finally {
        setIsLoading(false)
      }
    }

    void loadDoctor()
  }, [doctorId, router, tErrors])

  useEffect(() => {
    const loadSlots = async () => {
      if (!appointmentDate) return
      setIsLoadingSlots(true)
      try {
        const slots = await getAvailableSlotsAction(doctorId, appointmentDate)
        setAvailableSlots(slots)
        setSelectedSlot("")
      } catch {
        setAvailableSlots([])
      } finally {
        setIsLoadingSlots(false)
      }
    }

    void loadSlots()
  }, [appointmentDate, doctorId])

  const handleBook = async () => {
    if (!doctor || !selectedSlot || !appointmentDate || !reason.trim()) {
      setIsSuccessMessage(false)
      setMessage(tValidation("fillAllFields"))
      return
    }

    setIsBooking(true)
    setMessage("")
    setIsSuccessMessage(false)

    try {
      await createAppointmentAction({
        doctor_id: doctorId,
        appointment_date: appointmentDate,
        start_time: selectedSlot,
        appointment_type: appointmentType as "video" | "audio" | "chat",
        reason_for_visit: reason.trim(),
      })

      const successMsg = t("bookingSuccess")
      toast.success(successMsg)
      setIsSuccessMessage(true)
      setMessage(successMsg)
      setTimeout(() => {
        router.push("/dashboard/appointments")
      }, 1500)
    } catch (error) {
      const msg = error instanceof Error ? error.message : tErrors("bookAppointmentFailed")
      setIsSuccessMessage(false)
      setMessage(msg)
      toast.error(msg)
    } finally {
      setIsBooking(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (loadError) {
    return <ErrorState title={t("loadErrorTitle")} message={loadError} />
  }

  if (!doctor) {
    return (
      <EmptyState
        icon={CalendarX2}
        title={t("doctorNotFoundTitle")}
        description={t("doctorNotFoundDesc")}
        action={
          <Button asChild variant="outline">
            <Link href="/doctors">{t("browseVerified")}</Link>
          </Button>
        }
      />
    )
  }

  const doctorName = [doctor.first_name, doctor.last_name].filter(Boolean).join(" ")
  const specKey = doctor.specialization ? SPECIALIZATION_KEY_MAP[doctor.specialization] : undefined
  const specLabel = specKey ? tSpec(specKey) : doctor.specialization || tSpec("generalPractitioner")

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        title={t("bookTitle")}
        description={t("bookDescription")}
        backHref="/doctors"
        backLabel={tCommon("backToDoctors")}
      />

      <Card>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar size="lg">
              <AvatarFallback>{getInitials(doctorName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold truncate">{t("doctorTitlePrefix", { name: doctorName })}</h2>
              <p className="text-sm text-secondary font-medium">{specLabel}</p>
            </div>
          </div>
          <Badge variant="outline">{formatEtbCurrency(doctor.consultation_fee_birr, locale)}</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("appointmentDetailsTitle")}</CardTitle>
          <CardDescription>{t("appointmentDetailsDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="appointment-date"
              label={t("appointmentDateLabel")}
              type="date"
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              disabled={isBooking}
            />
            <FormField id="consultation-type" label={t("consultationTypeLabel")}>
              <Select value={appointmentType} onValueChange={setAppointmentType}>
                <SelectTrigger id="consultation-type" disabled={isBooking}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_TYPES.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {tAppt(`types.${type.labelKey}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          {appointmentDate && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">{t("availableSlotsLabel")}</p>
              {isLoadingSlots ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                </div>
              ) : availableSlots.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {availableSlots.map((slot) => (
                    <Button
                      key={slot.start_time}
                      type="button"
                      variant={selectedSlot === slot.start_time ? "secondary" : "outline"}
                      onClick={() => setSelectedSlot(slot.start_time)}
                      disabled={isBooking}
                    >
                      {formatAppointmentTime(appointmentDate, slot.start_time, locale)}
                    </Button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground rounded-lg border border-dashed border-border p-4">
                  {t("noSlotsForDate", { date: appointmentDate })}
                </p>
              )}
            </div>
          )}

          <Textarea
            id="reason-for-visit"
            label={t("reasonLabel")}
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t("reasonPlaceholder")}
            disabled={isBooking}
          />

          <div className="bg-muted/70 border border-border p-4 rounded-xl flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">{t("consultationFee")}</p>
              <p className="text-xs text-muted-foreground">{t("paymentRequiredNote")}</p>
            </div>
            <p className="text-2xl font-bold text-primary">{formatEtbCurrency(doctor.consultation_fee_birr, locale)}</p>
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

          <Button
            onClick={() => void handleBook()}
            disabled={!selectedSlot}
            isLoading={isBooking}
            loadingText={t("bookingInProgress")}
            variant="secondary"
            className="w-full"
            size="lg"
          >
            {t("confirmBooking")}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
