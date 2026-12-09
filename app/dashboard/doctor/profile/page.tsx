"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/ui/form-field"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { DOCTOR_SPECIALIZATIONS, SPECIALIZATION_KEY_MAP } from "@/lib/constants"
import type { DoctorVerificationStatus } from "@/lib/types"

interface DoctorProfileForm {
  license_number: string
  specialization: string
  experience_years: string
  consultation_fee_birr: string
  qualification: string
  bio_extended: string
}

export default function DoctorProfilePage() {
  const t = useTranslations("doctors")
  const tCommon = useTranslations("common")
  const tSpec = useTranslations("specializations")
  const tValidation = useTranslations("validation")
  const tErrors = useTranslations("errors")

  const [formData, setFormData] = useState<DoctorProfileForm>({
    license_number: "",
    specialization: "",
    experience_years: "",
    consultation_fee_birr: "",
    qualification: "",
    bio_extended: "",
  })
  const [verificationStatus, setVerificationStatus] = useState<DoctorVerificationStatus>("unsubmitted")
  const [verificationNotes, setVerificationNotes] = useState<string | null>(null)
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

    const loadProfile = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (!active) return
        if (authError) throw authError

        if (user) {
          const { data: doctorData, error } = await supabase
            .from("doctors")
            .select("*")
            .eq("id", user.id)
            .maybeSingle()

          if (!active) return
          if (error) throw error

          if (doctorData) {
            setFormData({
              license_number: doctorData.license_number ?? "",
              specialization: doctorData.specialization ?? "",
              experience_years:
                doctorData.experience_years !== null && doctorData.experience_years !== undefined
                  ? String(doctorData.experience_years)
                  : "",
              consultation_fee_birr:
                doctorData.consultation_fee_birr !== null && doctorData.consultation_fee_birr !== undefined
                  ? String(doctorData.consultation_fee_birr)
                  : "",
              qualification: doctorData.qualification ?? "",
              bio_extended: doctorData.bio_extended ?? "",
            })
            const status = doctorData.is_verified
              ? "verified"
              : ((doctorData.verification_status as DoctorVerificationStatus | undefined) ?? "unsubmitted")
            setVerificationStatus(status)
            setVerificationNotes(doctorData.verification_notes ?? null)
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : tErrors("loadProfileFailed"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadProfile()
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

      if (!user) throw new Error(tErrors("notAuthenticated"))

      if (!formData.license_number.trim() || !formData.specialization.trim()) {
        throw new Error(tValidation("licenseAndSpecRequired"))
      }

      const experienceYears = formData.experience_years ? Number.parseInt(formData.experience_years, 10) : null
      const consultationFee = formData.consultation_fee_birr
        ? Number.parseFloat(formData.consultation_fee_birr)
        : null

      if (experienceYears !== null && Number.isNaN(experienceYears)) {
        throw new Error(tValidation("invalidExperienceNumber"))
      }

      if (consultationFee !== null && Number.isNaN(consultationFee)) {
        throw new Error(tValidation("invalidFeeNumber"))
      }

      const nextVerificationStatus: DoctorVerificationStatus =
        verificationStatus === "verified" ? "verified" : "pending"

      const payload: Record<string, unknown> = {
        id: user.id,
        user_id: user.id,
        license_number: formData.license_number.trim(),
        specialization: formData.specialization,
        experience_years: experienceYears,
        consultation_fee_birr: consultationFee,
        qualification: formData.qualification.trim() || null,
        bio_extended: formData.bio_extended.trim() || null,
      }

      if (verificationStatus !== "verified") {
        payload.verification_status = "pending"
        payload.submitted_for_verification_at = new Date().toISOString()
      }

      const { error } = await supabase.from("doctors").upsert(payload, { onConflict: "id" })

      if (error) throw error
      setVerificationStatus(nextVerificationStatus)
      const successMsg =
        nextVerificationStatus === "pending" ? t("profileSubmittedVerification") : t("profileSaved")
      setIsSuccessMessage(true)
      setMessage(successMsg)
      toast.success(successMsg)
    } catch (error) {
      const msg = error instanceof Error ? error.message : tErrors("updateProfileFailed")
      setIsSuccessMessage(false)
      setMessage(msg)
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl space-y-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (loadError) {
    return <ErrorState title={tErrors("loadProfileFailed")} message={loadError} onRetry={handleRetry} />
  }

  const badgeVariant =
    verificationStatus === "verified" ? "success" : verificationStatus === "rejected" ? "cancelled" : "pending"

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title={t("profilePageTitle")}
        description={t("profilePageDesc")}
        backHref="/dashboard"
        backLabel={tCommon("backToDashboard")}
        actions={
          <Badge variant={badgeVariant}>
            {verificationStatus === "verified" ? (
              <ShieldCheck className="size-3.5" aria-hidden="true" />
            ) : verificationStatus === "rejected" ? (
              <ShieldAlert className="size-3.5" aria-hidden="true" />
            ) : (
              <ShieldQuestion className="size-3.5" aria-hidden="true" />
            )}
            {t(`verificationStatus.${verificationStatus}`)}
          </Badge>
        }
      />

      {verificationStatus === "rejected" && verificationNotes && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-destructive-surface border border-status-cancelled-border text-sm text-destructive"
        >
          <p className="font-semibold">{t("verificationRejectedReason")}</p>
          <p>{verificationNotes}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("profileCardTitle")}</CardTitle>
          <CardDescription>{t("profileCardDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="license-number"
              label={t("licenseLabel")}
              value={formData.license_number}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  license_number: e.target.value,
                })
              }
              disabled={isSaving}
            />
            <FormField id="specialization" label={t("specializationLabel")}>
              <Select
                value={formData.specialization}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    specialization: value,
                  })
                }
              >
                <SelectTrigger id="specialization" disabled={isSaving}>
                  <SelectValue placeholder={t("selectSpecialization")} />
                </SelectTrigger>
                <SelectContent>
                  {DOCTOR_SPECIALIZATIONS.map((spec) => (
                    <SelectItem key={spec} value={spec}>
                      {tSpec(SPECIALIZATION_KEY_MAP[spec])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="experience-years"
              label={t("experienceLabel")}
              type="number"
              value={formData.experience_years}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  experience_years: e.target.value,
                })
              }
              disabled={isSaving}
            />
            <Input
              id="consultation-fee"
              label={t("feeLabel")}
              type="number"
              value={formData.consultation_fee_birr}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  consultation_fee_birr: e.target.value,
                })
              }
              disabled={isSaving}
            />
          </div>

          <Input
            id="qualifications"
            label={t("qualificationsLabel")}
            value={formData.qualification}
            onChange={(e) =>
              setFormData({
                ...formData,
                qualification: e.target.value,
              })
            }
            placeholder={t("qualificationsPlaceholder")}
            disabled={isSaving}
          />

          <Textarea
            id="bio-extended"
            label={t("bioLabel")}
            rows={4}
            value={formData.bio_extended}
            onChange={(e) =>
              setFormData({
                ...formData,
                bio_extended: e.target.value,
              })
            }
            placeholder={t("bioPlaceholder")}
            disabled={isSaving}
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
            onClick={() => void handleSave()}
            isLoading={isSaving}
            loadingText={tCommon("saving")}
            variant="secondary"
            className="w-full"
          >
            {verificationStatus === "verified" ? t("saveProfile") : t("submitForVerification")}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
