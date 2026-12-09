"use client"

import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { Calendar, Check, Clock, MessageSquare, Phone, UserX, Video } from "lucide-react"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge, type BadgeVariant } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, getInitials } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { formatAppointmentDate, formatAppointmentTime, formatEtbCurrency } from "@/lib/format"
import type { AppointmentStatus } from "@/lib/types"

export interface AppointmentCardData {
  id: string
  appointment_date: string
  start_time: string
  end_time?: string
  scheduled_start_utc?: string | null
  scheduled_end_utc?: string | null
  status: string
  appointment_type: string
  reason_for_visit?: string | null
  cost_birr?: number | null
  counterpart_name: string
  counterpart_roleLabel?: string
}

const statusToVariant: Record<string, BadgeVariant> = {
  pending: "pending",
  confirmed: "confirmed",
  scheduled: "scheduled",
  ongoing: "ongoing",
  completed: "completed",
  cancelled: "cancelled",
  "no-show": "no-show",
}

function TypeIcon({ type }: { type: string }) {
  if (type === "audio") return <Phone className="size-4 text-secondary" aria-hidden="true" />
  if (type === "chat") return <MessageSquare className="size-4 text-secondary" aria-hidden="true" />
  return <Video className="size-4 text-secondary" aria-hidden="true" />
}

export function AppointmentCard({
  appointment,
  canJoin = true,
  isDoctor = false,
  onCancel,
  onStatusChange,
  updatingId,
}: {
  appointment: AppointmentCardData
  canJoin?: boolean
  isDoctor?: boolean
  onCancel?: (appointmentId: string) => void
  onStatusChange?: (appointmentId: string, nextStatus: AppointmentStatus) => void
  updatingId?: string | null
}) {
  const locale = useLocale()
  const tAppt = useTranslations("appointments")
  const tStatuses = useTranslations("statuses")

  const isBusy = updatingId === appointment.id
  const badgeVariant = statusToVariant[appointment.status] ?? "outline"
  const statusKeys = ["pending", "confirmed", "scheduled", "ongoing", "completed", "cancelled", "no-show"] as const
  const statusLabel = (statusKeys as readonly string[]).includes(appointment.status)
    ? tStatuses(appointment.status as (typeof statusKeys)[number])
    : appointment.status

  const typeKeys = ["video", "audio", "chat"] as const
  const typeLabel = (typeKeys as readonly string[]).includes(appointment.appointment_type)
    ? tAppt(`types.${appointment.appointment_type as (typeof typeKeys)[number]}`)
    : appointment.appointment_type

  const isActiveState =
    appointment.status === "pending" ||
    appointment.status === "confirmed" ||
    appointment.status === "scheduled" ||
    appointment.status === "ongoing"

  const isJoinable = canJoin && isActiveState
  const isCancellable = Boolean(onCancel) && isActiveState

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
  const formattedEnd = appointment.end_time
    ? formatAppointmentTime(appointment.appointment_date, appointment.end_time, locale, appointment.scheduled_end_utc)
    : ""

  return (
    <Card>
      <CardHeader className="pb-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar size="md">
              <AvatarFallback>{getInitials(appointment.counterpart_name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground truncate">{appointment.counterpart_name}</h2>
              {appointment.counterpart_roleLabel && (
                <p className="text-xs text-muted-foreground">{appointment.counterpart_roleLabel}</p>
              )}
            </div>
          </div>
          <Badge variant={badgeVariant}>{statusLabel}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-muted/60 p-3.5 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="size-4 text-primary shrink-0" aria-hidden="true" />
            <span className="font-medium text-foreground">{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-primary shrink-0" aria-hidden="true" />
            <span className="font-medium text-foreground">
              {formattedStart}
              {formattedEnd ? ` - ${formattedEnd}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <TypeIcon type={appointment.appointment_type} />
            <span className="font-medium text-foreground">{typeLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="min-w-0 flex-1">
            {appointment.reason_for_visit && (
              <p className="text-muted-foreground line-clamp-2">
                <span className="font-medium text-foreground">{tAppt("reasonPrefix")} </span>
                {appointment.reason_for_visit}
              </p>
            )}
          </div>
          <p className="font-semibold text-primary shrink-0">{formatEtbCurrency(appointment.cost_birr, locale)}</p>
        </div>
      </CardContent>

      {(isJoinable || isCancellable || (appointment.status === "completed" && !isDoctor)) && (
        <CardFooter className="border-t border-border flex-wrap justify-end gap-2.5 pt-4">
          {isDoctor && onStatusChange && appointment.status === "pending" && (
            <Button
              variant="outline"
              disabled={isBusy}
              onClick={() => onStatusChange(appointment.id, "confirmed")}
            >
              <Check className="size-4" aria-hidden="true" />
              {tAppt("confirmAction")}
            </Button>
          )}
          {isDoctor && onStatusChange && isActiveState && (
            <>
              <Button
                variant="outline"
                disabled={isBusy}
                onClick={() => onStatusChange(appointment.id, "completed")}
              >
                {tAppt("completeAction")}
              </Button>
              <Button
                variant="ghost"
                disabled={isBusy}
                onClick={() => onStatusChange(appointment.id, "no-show")}
              >
                <UserX className="size-4" aria-hidden="true" />
                {tAppt("noShowAction")}
              </Button>
            </>
          )}
          {isJoinable && (
            <Button asChild variant="secondary">
              <Link href={`/appointments/${appointment.id}/join`}>{tAppt("joinConsultation")}</Link>
            </Button>
          )}
          {isCancellable && onCancel && (
            <Button
              variant="destructive"
              isLoading={isBusy}
              loadingText={tAppt("cancelling")}
              onClick={() => onCancel(appointment.id)}
            >
              {tAppt("cancelAppointment")}
            </Button>
          )}
          {appointment.status === "completed" && !isDoctor && (
            <Button asChild variant="outline">
              <Link href={`/appointments/${appointment.id}/review`}>{tAppt("leaveReview")}</Link>
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  )
}

export function AppointmentCardSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-3.5 w-24" />
            </div>
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-4 w-2/3" />
      </CardContent>
    </Card>
  )
}
