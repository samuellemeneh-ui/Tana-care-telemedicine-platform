"use client"

import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { Award, CheckCircle2, Clock, Star } from "lucide-react"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage, getInitials } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { SPECIALIZATION_KEY_MAP } from "@/lib/constants"
import { formatEtbCurrency, formatRating } from "@/lib/format"

export interface DoctorCardData {
  id: string
  first_name: string | null
  last_name: string | null
  profile_picture_url?: string | null
  specialization: string | null
  experience_years: number | null
  consultation_fee_birr: number | null
  rating: number | null
  total_consultations: number | null
  is_verified?: boolean
  bio?: string | null
  languages?: string[] | null
}

export function DoctorCard({ doctor }: { doctor: DoctorCardData }) {
  const locale = useLocale()
  const tDoctors = useTranslations("doctors")
  const tSpec = useTranslations("specializations")

  const fullName = [doctor.first_name, doctor.last_name].filter(Boolean).join(" ") || tAppointmentsFallback(tDoctors)
  const displayName = tDoctors("doctorTitlePrefix", { name: fullName })
  const ratingValue = doctor.rating !== null && doctor.rating !== undefined ? Number(doctor.rating) : null
  const specKey = doctor.specialization ? SPECIALIZATION_KEY_MAP[doctor.specialization] : undefined
  const specLabel = specKey ? tSpec(specKey) : doctor.specialization || tSpec("generalPractitioner")

  return (
    <Card interactive className="h-full justify-between">
      <div className="space-y-4">
        <CardHeader className="pb-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <Avatar size="lg">
                {doctor.profile_picture_url && <AvatarImage src={doctor.profile_picture_url} alt={displayName} />}
                <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 space-y-1">
                <h2 className="text-lg font-semibold text-foreground truncate">{displayName}</h2>
                <p className="text-sm font-medium text-secondary truncate">{specLabel}</p>
              </div>
            </div>
            {ratingValue !== null && (
              <Badge variant="gold" aria-label={tDoctors("ratingAria", { rating: formatRating(ratingValue, locale) })}>
                <Star className="size-3.5 fill-current" aria-hidden="true" />
                {formatRating(ratingValue, locale)}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {doctor.is_verified !== false && (
              <Badge variant="success">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                {tDoctors("verifiedBadge")}
              </Badge>
            )}
            <Badge variant="outline">
              <Award className="size-3.5 text-primary" aria-hidden="true" />
              {tDoctors("experienceYears", { count: doctor.experience_years ?? 0 })}
            </Badge>
            <Badge variant="outline">
              <Clock className="size-3.5 text-secondary" aria-hidden="true" />
              {tDoctors("consultationsCount", { count: doctor.total_consultations ?? 0 })}
            </Badge>
          </div>

          {doctor.bio && <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{doctor.bio}</p>}

          {doctor.languages && doctor.languages.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {tDoctors("languagesLabel", { languages: doctor.languages.join(", ") })}
            </p>
          )}
        </CardContent>
      </div>

      <CardFooter className="border-t border-border justify-between gap-3 pt-4">
        <div>
          <p className="text-xs text-muted-foreground">{tDoctors("consultationFee")}</p>
          <p className="text-base font-bold text-primary">{formatEtbCurrency(doctor.consultation_fee_birr, locale)}</p>
        </div>
        <Button asChild variant="secondary">
          <Link href={`/doctors/${doctor.id}/book`}>{tDoctors("bookVisit")}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

function tAppointmentsFallback(tDoctors: ReturnType<typeof useTranslations<"doctors">>): string {
  return tDoctors("doctorTitlePrefix", { name: "" }).trim()
}

export function DoctorCardSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-0">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-14 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </CardContent>
      <CardFooter className="border-t border-border justify-between pt-4">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-11 w-28 rounded-lg" />
      </CardFooter>
    </Card>
  )
}
