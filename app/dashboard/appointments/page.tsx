"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { Calendar } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { AppointmentCard, AppointmentCardSkeleton } from "@/components/appointment-card"
import { toast } from "@/components/ui/sonner"
import { updateAppointmentStatusAction } from "@/lib/api/appointments-actions"
import type { AppointmentStatus } from "@/lib/types"

interface AppointmentRow {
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
  reason_for_visit: string | null
  cost_birr: number | null
  patients?: {
    id: string
    first_name: string | null
    last_name: string | null
  } | null
  doctor_name?: string
}

type AppointmentFilter = "all" | "pending" | "confirmed" | "upcoming" | "completed" | "cancelled"

export default function AppointmentsPage() {
  const t = useTranslations("appointments")
  const tDoctors = useTranslations("doctors")
  const tStatuses = useTranslations("statuses")
  const tErrors = useTranslations("errors")

  const [appointments, setAppointments] = useState<AppointmentRow[]>([])
  const [userType, setUserType] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [filter, setFilter] = useState<AppointmentFilter>("all")
  const [reloadKey, setReloadKey] = useState(0)

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  const handleStatusChange = async (appointmentId: string, nextStatus: AppointmentStatus) => {
    setUpdatingId(appointmentId)
    try {
      await updateAppointmentStatusAction(appointmentId, nextStatus)
      setAppointments((prev) =>
        prev.map((row) => (row.id === appointmentId ? { ...row, status: nextStatus } : row)),
      )
      toast.success(t("statusUpdatedToast", { status: tStatuses(nextStatus) }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setUpdatingId(null)
    }
  }

  useEffect(() => {
    let active = true

    const loadAppointments = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (!active) return
        if (authError) throw authError

        if (user) {
          const { data: userData, error: userError } = await supabase
            .from("users")
            .select("user_type")
            .eq("id", user.id)
            .single()

          if (!active) return
          if (userError) throw userError

          setUserType(userData?.user_type ?? null)

          let query = supabase
            .from("appointments")
            .select("*,patients:patient_id(id,first_name,last_name)")
            .order("appointment_date", { ascending: false })

          if (userData?.user_type === "doctor") {
            query = query.eq("doctor_id", user.id)
          } else {
            query = query.eq("patient_id", user.id)
          }

          const { data, error: apptError } = await query
          if (!active) return
          if (apptError) throw apptError

          let rows = (data as AppointmentRow[]) || []

          if (userData?.user_type !== "doctor" && rows.length > 0) {
            const doctorIds = Array.from(new Set(rows.map((r) => r.doctor_id)))
            const { data: doctorProfiles } = await supabase
              .from("appointment_doctor_profiles")
              .select("id,first_name,last_name")
              .in("id", doctorIds)

            const doctorMap = new Map(
              (doctorProfiles || []).map((doc) => [
                doc.id,
                [doc.first_name, doc.last_name].filter(Boolean).join(" "),
              ]),
            )
            rows = rows.map((row) => ({
              ...row,
              doctor_name: doctorMap.get(row.doctor_id) || "",
            }))
          }

          if (filter === "upcoming") {
            const nowMs = Date.now()
            rows = rows.filter((apt) => {
              const startMs = apt.scheduled_start_utc
                ? new Date(apt.scheduled_start_utc).getTime()
                : new Date(`${apt.appointment_date}T${apt.start_time}+03:00`).getTime()
              return (
                startMs >= nowMs &&
                (apt.status === "pending" || apt.status === "confirmed" || apt.status === "scheduled")
              )
            })
          } else if (filter !== "all") {
            rows = rows.filter((apt) => apt.status === filter)
          }

          setAppointments(rows)
          setErrorMessage(null)
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : tErrors("loadAppointmentsFailed"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadAppointments()
    return () => {
      active = false
    }
  }, [filter, reloadKey, tErrors])

  const filterLabels: Record<AppointmentFilter, string> = {
    all: t("filterAll"),
    pending: tStatuses("pending"),
    confirmed: tStatuses("confirmed"),
    upcoming: t("filterUpcoming"),
    completed: t("filterCompleted"),
    cancelled: tStatuses("cancelled"),
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          userType !== "doctor" ? (
            <Button asChild variant="secondary">
              <Link href="/doctors">{t("bookConsultation")}</Link>
            </Button>
          ) : undefined
        }
      />

      <div className="flex gap-2 flex-wrap" role="tablist" aria-label={t("filterAria")}>
        {(["all", "pending", "confirmed", "upcoming", "completed", "cancelled"] as const).map((f) => (
          <Button
            key={f}
            type="button"
            variant={filter === f ? "secondary" : "outline"}
            onClick={() => {
              setIsLoading(true)
              setFilter(f)
            }}
          >
            {filterLabels[f]}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4" aria-label={t("loadingAria")}>
          <AppointmentCardSkeleton />
          <AppointmentCardSkeleton />
        </div>
      ) : errorMessage ? (
        <ErrorState title={t("loadErrorTitle")} message={errorMessage} onRetry={handleRetry} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={filter === "upcoming" ? t("emptyUpcomingTitle") : t("emptyDefaultTitle")}
          description={t("emptyDescription")}
          action={
            userType !== "doctor" ? (
              <Button asChild variant="secondary">
                <Link href="/doctors">{tDoctors("title")}</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {appointments.map((apt) => {
            const isDoctor = userType === "doctor"
            const counterpartName = isDoctor
              ? [apt.patients?.first_name, apt.patients?.last_name].filter(Boolean).join(" ") || t("rolePatient")
              : tDoctors("doctorTitlePrefix", { name: apt.doctor_name || t("roleDoctor") })

            return (
              <AppointmentCard
                key={apt.id}
                canJoin
                isDoctor={isDoctor}
                updatingId={updatingId}
                onCancel={(id) => void handleStatusChange(id, "cancelled")}
                onStatusChange={(id, nextStatus) => void handleStatusChange(id, nextStatus)}
                appointment={{
                  id: apt.id,
                  appointment_date: apt.appointment_date,
                  start_time: apt.start_time,
                  end_time: apt.end_time,
                  scheduled_start_utc: apt.scheduled_start_utc,
                  scheduled_end_utc: apt.scheduled_end_utc,
                  status: apt.status,
                  appointment_type: apt.appointment_type,
                  reason_for_visit: apt.reason_for_visit,
                  cost_birr: apt.cost_birr,
                  counterpart_name: counterpartName,
                  counterpart_roleLabel: isDoctor ? t("rolePatient") : t("roleDoctor"),
                }}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
