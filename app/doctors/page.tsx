"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { Search, Stethoscope } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/ui/form-field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { DoctorCard, DoctorCardSkeleton, type DoctorCardData } from "@/components/doctor-card"
import { DOCTOR_SPECIALIZATIONS, SPECIALIZATION_KEY_MAP } from "@/lib/constants"

export default function DoctorsPage() {
  const t = useTranslations("doctors")
  const tSpec = useTranslations("specializations")
  const tErrors = useTranslations("errors")

  const [doctors, setDoctors] = useState<DoctorCardData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedSpec, setSelectedSpec] = useState("all")
  const [reloadKey, setReloadKey] = useState(0)

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  const handleClearFilters = () => {
    setSearchTerm("")
    setSelectedSpec("all")
  }

  useEffect(() => {
    let active = true

    const loadDoctors = async () => {
      try {
        const supabase = createClient()

        let query = supabase.from("public_doctor_profiles").select("*").order("rating", { ascending: false })

        if (selectedSpec !== "all") {
          query = query.eq("specialization", selectedSpec)
        }

        const { data, error } = await query
        if (!active) return
        if (error) throw error

        let filteredDoctors = (data as DoctorCardData[]) || []

        if (searchTerm.trim()) {
          const term = searchTerm.trim().toLowerCase()
          filteredDoctors = filteredDoctors.filter(
            (doc) =>
              (doc.first_name ?? "").toLowerCase().includes(term) ||
              (doc.last_name ?? "").toLowerCase().includes(term) ||
              (doc.specialization ?? "").toLowerCase().includes(term),
          )
        }

        setDoctors(filteredDoctors)
        setErrorMessage(null)
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : tErrors("loadDoctorsFailed"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    const delay = searchTerm.trim() ? 250 : 0
    const timer = setTimeout(() => {
      void loadDoctors()
    }, delay)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [searchTerm, selectedSpec, reloadKey, tErrors])

  return (
    <div className="space-y-8">
      <PageHeader title={t("title")} description={t("description")} />

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="md:col-span-2">
          <Input
            id="doctor-search"
            label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <FormField id="doctor-spec" label={t("specializationLabel")}>
          <Select value={selectedSpec} onValueChange={setSelectedSpec}>
            <SelectTrigger id="doctor-spec">
              <SelectValue placeholder={t("allSpecializations")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allSpecializations")}</SelectItem>
              {DOCTOR_SPECIALIZATIONS.map((spec) => (
                <SelectItem key={spec} value={spec}>
                  {tSpec(SPECIALIZATION_KEY_MAP[spec])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      {/* Doctors Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label={t("loadingAria")}>
          <DoctorCardSkeleton />
          <DoctorCardSkeleton />
          <DoctorCardSkeleton />
        </div>
      ) : errorMessage ? (
        <ErrorState title={t("loadErrorTitle")} message={errorMessage} onRetry={handleRetry} />
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={searchTerm || selectedSpec !== "all" ? Search : Stethoscope}
          title={t("emptyTitle")}
          description={searchTerm || selectedSpec !== "all" ? t("emptyFilteredDesc") : t("emptyDefaultDesc")}
          action={
            searchTerm || selectedSpec !== "all" ? (
              <Button variant="outline" onClick={handleClearFilters}>
                {t("clearFilters")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      )}
    </div>
  )
}
