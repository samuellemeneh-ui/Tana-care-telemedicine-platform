import Image from "next/image"
import Link from "next/link"
import { getLocale, getTranslations } from "next-intl/server"
import { BookOpen, Eye } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ARTICLE_CATEGORY_KEY_MAP } from "@/lib/constants"
import { formatDateTimeAddis, formatNumber } from "@/lib/format"

export default async function HealthArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const locale = await getLocale()
  const t = await getTranslations("articles")
  const tCat = await getTranslations("articleCategories")
  const tDoctors = await getTranslations("doctors")

  const supabase = await createClient()
  const { data: article } = await supabase
    .from("health_articles")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle()

  if (!article) {
    return (
      <EmptyState
        icon={BookOpen}
        title={t("notFoundTitle")}
        description={t("notFoundDesc")}
        action={
          <Button asChild variant="outline">
            <Link href="/health-articles">{t("backToArticles")}</Link>
          </Button>
        }
      />
    )
  }

  // Safely increment view counter (non-blocking)
  await supabase.rpc("increment_article_view", { p_slug: slug }).then(
    () => undefined,
    () => undefined,
  )

  let authorName = t("editorialAuthor")
  if (article.author_id) {
    const { data: authorRow } = await supabase
      .from("public_article_authors")
      .select("first_name,last_name")
      .eq("id", article.author_id)
      .maybeSingle()
    const full = [authorRow?.first_name, authorRow?.last_name].filter(Boolean).join(" ")
    if (full) authorName = full
  }

  const catKey = ARTICLE_CATEGORY_KEY_MAP[article.category]
  const catLabel = catKey ? tCat(catKey) : article.category
  const paragraphs = String(article.content || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)

  return (
    <article className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title={article.title}
        description={article.excerpt ?? undefined}
        backHref="/health-articles"
        backLabel={t("backToArticles")}
        actions={<Badge variant="outline">{catLabel}</Badge>}
      />

      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span>{t("byAuthor", { author: authorName })}</span>
        {article.published_at && <span>{formatDateTimeAddis(article.published_at, locale)}</span>}
        <span className="inline-flex items-center gap-1.5">
          <Eye className="size-4" aria-hidden="true" />
          {formatNumber((article.view_count ?? 0) + 1, locale)}
        </span>
      </div>

      {article.featured_image_url && (
        <div className="relative w-full h-64 sm:h-80 rounded-xl overflow-hidden border border-border bg-muted">
          <Image
            src={article.featured_image_url}
            alt={article.title}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
      )}

      <Card>
        <CardContent className="space-y-4 text-base leading-relaxed text-foreground">
          {paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">{t("consultDoctorPrompt")}</h2>
            <p className="text-sm text-muted-foreground">{t("consultDoctorDesc")}</p>
          </div>
          <Button asChild variant="secondary">
            <Link href="/doctors">{tDoctors("browseVerified")}</Link>
          </Button>
        </CardContent>
      </Card>
    </article>
  )
}
