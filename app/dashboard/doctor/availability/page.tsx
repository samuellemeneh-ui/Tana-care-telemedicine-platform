"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { DAY_KEY_MAP, DAYS_OF_WEEK } from "@/lib/constants"

interface AvailabilitySlot {
  id?: string
  day_of_week: string
  start_time: string
  end_time: string
  slot_duration_minutes: number
  max_slots_per_day: number
  is_available: boolean
}

export default function AvailabilityPage() {
  const t = useTranslations("doctors")
  const tCommon = useTranslations("common")
  const tDays = useTranslations("days")
  const tErrors = useTranslations("errors")

  const [availability, setAvailability] = useState<AvailabilitySlot[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [isSuccessMessage, setIsSuccessMessage] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let active = true

    const loadAvailability = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (!active) return
        if (authError) throw authError

        if (user) {
          const { data: availData, error } = await supabase
            .from("doctor_availability")
            .select("*")
            .eq("doctor_id", user.id)

          if (!active) return
          if (error) throw error

          if (availData && availData.length > 0) {
            setAvailability(availData as AvailabilitySlot[])
          } else {
            setAvailability(
              DAYS_OF_WEEK.map((day) => ({
                day_of_week: day,
                start_time: "09:00",
                end_time: "17:00",
                slot_duration_minutes: 30,
                max_slots_per_day: 8,
                is_available: true,
              })),
            )
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : tErrors("updateAvailabilityFailed"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadAvailability()
    return () => {
      active = false
    }
  }, [reloadKey, tErrors])

  const handleSave = async () => {
    setIsSaving(true)
    setMessage("")
    setIsSuccessMessage(false)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { error: deleteError } = await supabase.from("doctor_availability").delete().eq("doctor_id", user.id)
        if (deleteError) throw deleteError

        const activeSlots = availability
          .filter((a) => a.is_available)
          .map((a) => ({
            doctor_id: user.id,
            day_of_week: a.day_of_week,
            start_time: a.start_time,
            end_time: a.end_time,
            slot_duration_minutes: a.slot_duration_minutes,
            max_slots_per_day: a.max_slots_per_day,
          }))

        if (activeSlots.length > 0) {
          const { error } = await supabase.from("doctor_availability").insert(activeSlots)
          if (error) throw error
        }

        const successMsg = t("availabilitySaved")
        setIsSuccessMessage(true)
        setMessage(successMsg)
        toast.success(successMsg)
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : tErrors("updateAvailabilityFailed")
      setIsSuccessMessage(false)
      setMessage(msg)
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (loadError) {
    return <ErrorState title={t("availabilityPageTitle")} message={loadError} onRetry={handleRetry} />
  }

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title={t("availabilityPageTitle")}
        description={t("availabilityPageDesc")}
        backHref="/dashboard"
        backLabel={tCommon("backToDashboard")}
      />

      <Card>
        <CardHeader>
          <CardTitle>{t("weeklyScheduleTitle")}</CardTitle>
          <CardDescription>{t("weeklyScheduleDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {availability.map((slot, idx) => {
            const dayKey = DAY_KEY_MAP[slot.day_of_week]
            const dayLabel = dayKey ? tDays(dayKey) : slot.day_of_week

            return (
              <div key={slot.day_of_week} className="p-4 border border-border rounded-xl space-y-4 bg-muted/20">
                <div className="flex items-center gap-3 min-h-11">
                  <Checkbox
                    id={`day-${slot.day_of_week}`}
                    checked={slot.is_available}
                    onCheckedChange={(checked) => {
                      const newAvail = [...availability]
                      newAvail[idx].is_available = checked === true
                      setAvailability(newAvail)
                    }}
                    disabled={isSaving}
                  />
                  <Label htmlFor={`day-${slot.day_of_week}`} className="font-semibold text-base cursor-pointer">
                    {dayLabel}
                  </Label>
                </div>

                {slot.is_available && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:pl-7">
                    <Input
                      id={`start-${slot.day_of_week}`}
                      label={t("startTime")}
                      type="time"
                      value={slot.start_time}
                      onChange={(e) => {
                        const newAvail = [...availability]
                        newAvail[idx].start_time = e.target.value
                        setAvailability(newAvail)
                      }}
                      disabled={isSaving}
                    />
                    <Input
                      id={`end-${slot.day_of_week}`}
                      label={t("endTime")}
                      type="time"
                      value={slot.end_time}
                      onChange={(e) => {
                        const newAvail = [...availability]
                        newAvail[idx].end_time = e.target.value
                        setAvailability(newAvail)
                      }}
                      disabled={isSaving}
                    />
                    <Input
                      id={`duration-${slot.day_of_week}`}
                      label={t("slotDuration")}
                      type="number"
                      value={slot.slot_duration_minutes}
                      onChange={(e) => {
                        const newAvail = [...availability]
                        newAvail[idx].slot_duration_minutes = Number.parseInt(e.target.value, 10) || 30
                        setAvailability(newAvail)
                      }}
                      disabled={isSaving}
                    />
                    <Input
                      id={`max-${slot.day_of_week}`}
                      label={t("maxSlotsPerDay")}
                      type="number"
                      value={slot.max_slots_per_day}
                      onChange={(e) => {
                        const newAvail = [...availability]
                        newAvail[idx].max_slots_per_day = Number.parseInt(e.target.value, 10) || 8
                        setAvailability(newAvail)
                      }}
                      disabled={isSaving}
                    />
                  </div>
                )}
              </div>
            )
          })}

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
            onClick={() => void handleSave()}
            isLoading={isSaving}
            loadingText={tCommon("saving")}
            variant="secondary"
            className="w-full"
          >
            {t("saveAvailability")}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
