"use client"

import { useEffect, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { BookOpen, Calendar, CheckCircle2, ShieldCheck, Star, Trash2, Users, XCircle } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { StatCard } from "@/components/ui/stat-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/ui/form-field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { ARTICLE_CATEGORIES, ARTICLE_CATEGORY_KEY_MAP, SPECIALIZATION_KEY_MAP } from "@/lib/constants"
import { formatDateTimeAddis, formatEtbCurrency, formatNumber } from "@/lib/format"
import {
  createHealthArticleAction,
  deleteArticleAction,
  deleteReviewAction,
  getAdminOverviewAction,
  toggleArticlePublishAction,
  updateUserRoleAction,
  verifyDoctorAction,
} from "@/lib/api/admin-actions"
import type { UserType } from "@/lib/types"

type AdminTab = "doctors" | "users" | "articles" | "reviews"

interface AdminDoctorRow {
  id: string
  license_number: string | null
  specialization: string | null
  experience_years: number | null
  consultation_fee_birr: number | null
  is_verified: boolean
  verification_status?: string
  verification_notes?: string | null
  users?: { first_name: string | null; last_name: string | null; email: string } | null
}

interface AdminUserRow {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  user_type: UserType
  created_at: string
}

interface AdminArticleRow {
  id: string
  title: string
  slug: string
  category: string
  excerpt: string | null
  is_published: boolean
  view_count: number | null
}

interface AdminReviewRow {
  id: string
  rating: number
  comment: string | null
  is_anonymous: boolean
  created_at: string
}

export function AdminDashboardClient() {
  const locale = useLocale()
  const t = useTranslations("admin")
  const tCommon = useTranslations("common")
  const tSpec = useTranslations("specializations")
  const tCat = useTranslations("articleCategories")
  const tErrors = useTranslations("errors")

  const [tab, setTab] = useState<AdminTab>("doctors")
  const [doctors, setDoctors] = useState<AdminDoctorRow[]>([])
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [articles, setArticles] = useState<AdminArticleRow[]>([])
  const [reviews, setReviews] = useState<AdminReviewRow[]>([])
  const [totalAppointments, setTotalAppointments] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>({})
  const [reloadKey, setReloadKey] = useState(0)

  const [newTitle, setNewTitle] = useState("")
  const [newSlug, setNewSlug] = useState("")
  const [newCategory, setNewCategory] = useState<string>(ARTICLE_CATEGORIES[0])
  const [newExcerpt, setNewExcerpt] = useState("")
  const [newContent, setNewContent] = useState("")

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let active = true

    const loadOverview = async () => {
      try {
        const data = await getAdminOverviewAction()
        if (!active) return
        setDoctors(data.doctors as AdminDoctorRow[])
        setUsers(data.users as AdminUserRow[])
        setArticles(data.articles as AdminArticleRow[])
        setReviews(data.reviews as AdminReviewRow[])
        setTotalAppointments(data.totalAppointments)
        setErrorMessage(null)
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : tErrors("generic"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadOverview()
    return () => {
      active = false
    }
  }, [reloadKey, tErrors])

  const handleVerifyDoctor = async (doctorId: string, decision: "verified" | "rejected") => {
    setBusyId(doctorId)
    try {
      await verifyDoctorAction(doctorId, decision, rejectionNotes[doctorId])
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctorId
            ? {
                ...d,
                is_verified: decision === "verified",
                verification_status: decision,
                verification_notes: rejectionNotes[doctorId] || null,
              }
            : d,
        ),
      )
      toast.success(decision === "verified" ? t("doctorVerifiedToast") : t("doctorRejectedToast"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setBusyId(null)
    }
  }

  const handleRoleChange = async (userId: string, nextRole: UserType) => {
    setBusyId(userId)
    try {
      await updateUserRoleAction(userId, nextRole)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, user_type: nextRole } : u)))
      toast.success(t("userRoleUpdatedToast"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setBusyId(null)
    }
  }

  const handleCreateArticle = async () => {
    setBusyId("new-article")
    try {
      const created = await createHealthArticleAction({
        title: newTitle,
        slug: newSlug,
        category: newCategory,
        excerpt: newExcerpt,
        content: newContent,
        is_published: true,
      })
      setArticles((prev) => [created as AdminArticleRow, ...prev])
      setNewTitle("")
      setNewSlug("")
      setNewExcerpt("")
      setNewContent("")
      toast.success(t("articleCreatedToast"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleArticle = async (articleId: string, nextPublished: boolean) => {
    setBusyId(articleId)
    try {
      await toggleArticlePublishAction(articleId, nextPublished)
      setArticles((prev) => prev.map((a) => (a.id === articleId ? { ...a, is_published: nextPublished } : a)))
      toast.success(t("articleUpdatedToast"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setBusyId(null)
    }
  }

  const handleDeleteArticle = async (articleId: string) => {
    setBusyId(articleId)
    try {
      await deleteArticleAction(articleId)
      setArticles((prev) => prev.filter((a) => a.id !== articleId))
      toast.success(t("articleDeletedToast"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setBusyId(null)
    }
  }

  const handleDeleteReview = async (reviewId: string) => {
    setBusyId(reviewId)
    try {
      await deleteReviewAction(reviewId)
      setReviews((prev) => prev.filter((r) => r.id !== reviewId))
      toast.success(t("reviewDeletedToast"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tErrors("generic"))
    } finally {
      setBusyId(null)
    }
  }

  const pendingDoctorsCount = doctors.filter((d) => !d.is_verified).length

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid sm:grid-cols-4 gap-4">
          <StatCard label="" value="" isLoading />
          <StatCard label="" value="" isLoading />
          <StatCard label="" value="" isLoading />
          <StatCard label="" value="" isLoading />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (errorMessage) {
    return <ErrorState title={t("loadErrorTitle")} message={errorMessage} onRetry={handleRetry} />
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t("pageTitle")} description={t("pageDescription")} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t("statPendingDoctors")}
          value={formatNumber(pendingDoctorsCount, locale)}
          icon={ShieldCheck}
          tone="gold"
        />
        <StatCard label={t("statTotalUsers")} value={formatNumber(users.length, locale)} icon={Users} tone="primary" />
        <StatCard
          label={t("statAppointments")}
          value={formatNumber(totalAppointments, locale)}
          icon={Calendar}
          tone="secondary"
        />
        <StatCard
          label={t("statArticles")}
          value={formatNumber(articles.length, locale)}
          icon={BookOpen}
          tone="primary"
        />
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("tabsAria")}>
        {(["doctors", "users", "articles", "reviews"] as const).map((item) => (
          <Button
            key={item}
            type="button"
            variant={tab === item ? "secondary" : "outline"}
            onClick={() => setTab(item)}
          >
            {t(`tabs.${item}`)}
          </Button>
        ))}
      </div>

      {tab === "doctors" && (
        <div className="space-y-4">
          {doctors.length === 0 ? (
            <EmptyState icon={ShieldCheck} title={t("emptyDoctorsTitle")} description={t("emptyDoctorsDesc")} />
          ) : (
            doctors.map((doc) => {
              const name = [doc.users?.first_name, doc.users?.last_name].filter(Boolean).join(" ") || doc.users?.email
              const specKey = doc.specialization ? SPECIALIZATION_KEY_MAP[doc.specialization] : undefined
              const specLabel = specKey ? tSpec(specKey) : doc.specialization || tCommon("notSet")
              const isBusy = busyId === doc.id

              return (
                <Card key={doc.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <CardTitle>{name}</CardTitle>
                        <CardDescription>
                          {doc.users?.email} • {specLabel}
                        </CardDescription>
                      </div>
                      <Badge variant={doc.is_verified ? "success" : doc.verification_status === "rejected" ? "cancelled" : "pending"}>
                        {doc.is_verified ? t("verified") : doc.verification_status === "rejected" ? t("rejected") : t("pending")}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">{t("licenseField")}</p>
                        <p className="font-medium">{doc.license_number || tCommon("notSet")}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t("experienceField")}</p>
                        <p className="font-medium">{formatNumber(doc.experience_years ?? 0, locale)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t("feeField")}</p>
                        <p className="font-medium">{formatEtbCurrency(doc.consultation_fee_birr, locale)}</p>
                      </div>
                    </div>

                    <Input
                      id={`notes-${doc.id}`}
                      label={t("verificationNotesLabel")}
                      placeholder={t("verificationNotesPlaceholder")}
                      value={rejectionNotes[doc.id] ?? doc.verification_notes ?? ""}
                      onChange={(e) => setRejectionNotes({ ...rejectionNotes, [doc.id]: e.target.value })}
                      disabled={isBusy}
                    />

                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        variant="secondary"
                        disabled={isBusy || doc.is_verified}
                        isLoading={isBusy}
                        onClick={() => void handleVerifyDoctor(doc.id, "verified")}
                      >
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        {t("approveDoctor")}
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={isBusy}
                        onClick={() => void handleVerifyDoctor(doc.id, "rejected")}
                      >
                        <XCircle className="size-4" aria-hidden="true" />
                        {t("rejectDoctor")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          {users.length === 0 ? (
            <EmptyState icon={Users} title={t("emptyUsersTitle")} description={t("emptyUsersDesc")} />
          ) : (
            users.map((u) => {
              const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email
              const isBusy = busyId === u.id
              return (
                <Card key={u.id}>
                  <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{name}</p>
                      <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTimeAddis(u.created_at, locale)}</p>
                    </div>
                    <div className="w-full sm:w-48">
                      <FormField id={`role-${u.id}`} label={t("roleLabel")}>
                        <Select
                          value={u.user_type}
                          onValueChange={(value) => void handleRoleChange(u.id, value as UserType)}
                        >
                          <SelectTrigger id={`role-${u.id}`} disabled={isBusy}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="patient">{t("roles.patient")}</SelectItem>
                            <SelectItem value="doctor">{t("roles.doctor")}</SelectItem>
                            <SelectItem value="admin">{t("roles.admin")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormField>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      )}

      {tab === "articles" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("createArticleTitle")}</CardTitle>
              <CardDescription>{t("createArticleDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  id="article-title"
                  label={t("articleTitleLabel")}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <Input
                  id="article-slug"
                  label={t("articleSlugLabel")}
                  placeholder={t("articleSlugPlaceholder")}
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                />
              </div>
              <FormField id="article-cat" label={t("articleCategoryLabel")}>
                <Select value={newCategory} onValueChange={setNewCategory}>
                  <SelectTrigger id="article-cat">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ARTICLE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {tCat(ARTICLE_CATEGORY_KEY_MAP[cat])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <Input
                id="article-excerpt"
                label={t("articleExcerptLabel")}
                value={newExcerpt}
                onChange={(e) => setNewExcerpt(e.target.value)}
              />
              <Textarea
                id="article-content"
                label={t("articleContentLabel")}
                rows={4}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
              />
              <Button
                variant="secondary"
                isLoading={busyId === "new-article"}
                onClick={() => void handleCreateArticle()}
              >
                {t("publishArticle")}
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {articles.length === 0 ? (
              <EmptyState icon={BookOpen} title={t("emptyArticlesTitle")} description={t("emptyArticlesDesc")} />
            ) : (
              articles.map((article) => (
                <Card key={article.id}>
                  <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-foreground truncate">{article.title}</p>
                        <Badge variant={article.is_published ? "success" : "outline"}>
                          {article.is_published ? t("published") : t("draft")}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">/health-articles/{article.slug}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        disabled={busyId === article.id}
                        onClick={() => void handleToggleArticle(article.id, !article.is_published)}
                      >
                        {article.is_published ? t("unpublish") : t("publish")}
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={busyId === article.id}
                        onClick={() => void handleDeleteArticle(article.id)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                        {t("delete")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <EmptyState icon={Star} title={t("emptyReviewsTitle")} description={t("emptyReviewsDesc")} />
          ) : (
            reviews.map((rev) => (
              <Card key={rev.id}>
                <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="gold">{rev.rating} ★</Badge>
                      <span className="text-xs text-muted-foreground">{formatDateTimeAddis(rev.created_at, locale)}</span>
                    </div>
                    <p className="text-sm text-foreground">{rev.comment || t("noComment")}</p>
                  </div>
                  <Button
                    variant="destructive"
                    disabled={busyId === rev.id}
                    onClick={() => void handleDeleteReview(rev.id)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t("delete")}
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  )
}
