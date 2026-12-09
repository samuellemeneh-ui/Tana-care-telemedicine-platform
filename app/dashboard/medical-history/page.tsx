"use client"

import { useEffect, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { FileHeart, Plus } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { formatAppointmentDate } from "@/lib/format"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface MedicalHistoryRecord {
  id: string
  patient_id: string
  condition_name: string
  diagnosis_date: string | null
  status: "active" | "inactive" | "resolved" | null
  notes: string | null
}

export default function MedicalHistoryPage() {
  const locale = useLocale()
  const t = useTranslations("medicalHistory")
  const tCommon = useTranslations("common")
  const tStatuses = useTranslations("statuses")
  const tErrors = useTranslations("errors")

  const [medicalHistory, setMedicalHistory] = useState<MedicalHistoryRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isAddingRecord, setIsAddingRecord] = useState(false)
  const [newCondition, setNewCondition] = useState("")
  const [message, setMessage] = useState("")
  const [isSuccessMessage, setIsSuccessMessage] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let active = true

    const loadHistory = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (!active) return
        if (authError) throw authError

        if (user) {
          const { data, error } = await supabase
            .from("medical_history")
            .select("*")
            .eq("patient_id", user.id)
            .order("diagnosis_date", { ascending: false })

          if (!active) return
          if (error) throw error

          setMedicalHistory((data as MedicalHistoryRecord[]) || [])
          setLoadError(null)
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : tErrors("loadMedicalHistoryFailed"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadHistory()
    return () => {
      active = false
    }
  }, [reloadKey, tErrors])

  const handleAddCondition = async () => {
    if (!newCondition.trim()) return

    setIsAddingRecord(true)
    setMessage("")
    setIsSuccessMessage(false)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) throw new Error(tErrors("notAuthenticated"))

      const { error } = await supabase.from("medical_history").insert({
        patient_id: user.id,
        condition_name: newCondition.trim(),
        status: "active",
        diagnosis_date: new Date().toISOString().split("T")[0],
      })

      if (error) throw error

      const successMsg = t("conditionAdded")
      setNewCondition("")
      setIsSuccessMessage(true)
      setMessage(successMsg)
      toast.success(successMsg)
      setDialogOpen(false)

      const { data } = await supabase
        .from("medical_history")
        .select("*")
        .eq("patient_id", user.id)
        .order("diagnosis_date", { ascending: false })

      setMedicalHistory((data as MedicalHistoryRecord[]) || [])
    } catch (error) {
      const msg = error instanceof Error ? error.message : tErrors("addConditionFailed")
      setIsSuccessMessage(false)
      setMessage(msg)
      toast.error(msg)
    } finally {
      setIsAddingRecord(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary">
                <Plus className="size-4" aria-hidden="true" />
                {t("addCondition")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("dialogTitle")}</DialogTitle>
                <DialogDescription>{t("dialogDescription")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  id="condition"
                  label={t("conditionLabel")}
                  placeholder={t("conditionPlaceholder")}
                  value={newCondition}
                  onChange={(e) => setNewCondition(e.target.value)}
                  disabled={isAddingRecord}
                />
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
                  onClick={() => void handleAddCondition()}
                  disabled={!newCondition.trim()}
                  isLoading={isAddingRecord}
                  loadingText={t("adding")}
                  variant="secondary"
                  className="w-full"
                >
                  {t("addCondition")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading ? (
        <div className="space-y-4" aria-label={t("loadingAria")}>
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : loadError ? (
        <ErrorState title={t("loadErrorTitle")} message={loadError} onRetry={handleRetry} />
      ) : medicalHistory.length === 0 ? (
        <EmptyState
          icon={FileHeart}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button variant="secondary" onClick={() => setDialogOpen(true)}>
              {t("addFirstCondition")}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {medicalHistory.map((history) => {
            const statusKey = history.status ?? "active"
            const formattedDate = history.diagnosis_date
              ? formatAppointmentDate(history.diagnosis_date, locale)
              : tCommon("unknownDate")

            return (
              <Card key={history.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{history.condition_name}</CardTitle>
                      <CardDescription>{t("diagnosedOn", { date: formattedDate })}</CardDescription>
                    </div>
                    <Badge variant={statusKey === "active" ? "warning" : "success"}>
                      {tStatuses(statusKey)}
                    </Badge>
                  </div>
                </CardHeader>
                {history.notes && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">{history.notes}</p>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
