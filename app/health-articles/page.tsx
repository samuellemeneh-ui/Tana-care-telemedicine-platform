"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { BookOpen, Eye, Search } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/ui/form-field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { ARTICLE_CATEGORIES, ARTICLE_CATEGORY_KEY_MAP } from "@/lib/constants"
import { formatNumber } from "@/lib/format"

interface ArticleItem {
  id: string
  title: string
  slug: string
  excerpt: string | null
  category: string
  featured_image_url: string | null
  author_id: string | null
  view_count: number | null
  author_name?: string | null
}

export default function HealthArticlesPage() {
  const locale = useLocale()
  const t = useTranslations("articles")
  const tCat = useTranslations("articleCategories")
  const tDoctors = useTranslations("doctors")
  const tErrors = useTranslations("errors")

  const [articles, setArticles] = useState<ArticleItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [reloadKey, setReloadKey] = useState(0)

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  const handleClearFilters = () => {
    setSearchTerm("")
    setSelectedCategory("all")
  }

  useEffect(() => {
    let active = true

    const loadArticles = async () => {
      try {
        const supabase = createClient()

        const { data, error } = await supabase
          .from("health_articles")
          .select("*")
          .eq("is_published", true)
          .order("published_at", { ascending: false })

        if (!active) return
        if (error) throw error

        let filtered = (data as ArticleItem[]) || []

        const authorIds = Array.from(
          new Set(filtered.map((a) => a.author_id).filter((id): id is string => Boolean(id))),
        )
        if (authorIds.length > 0) {
          const { data: authors } = await supabase
            .from("public_article_authors")
            .select("id,first_name,last_name")
            .in("id", authorIds)

          const authorMap = new Map(
            (authors || []).map((a) => [
              a.id,
              [a.first_name, a.last_name].filter(Boolean).join(" ") || t("editorialAuthor"),
            ]),
          )
          filtered = filtered.map((article) => ({
            ...article,
            author_name: article.author_id ? authorMap.get(article.author_id) ?? null : null,
          }))
        }

        if (selectedCategory !== "all") {
          filtered = filtered.filter((a) => a.category === selectedCategory)
        }

        if (searchTerm.trim()) {
          const term = searchTerm.trim().toLowerCase()
          filtered = filtered.filter(
            (a) => a.title.toLowerCase().includes(term) || (a.excerpt ?? "").toLowerCase().includes(term),
          )
        }

        setArticles(filtered)
        setErrorMessage(null)
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : tErrors("loadArticlesFailed"))
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    const delay = searchTerm.trim() ? 250 : 0
    const timer = setTimeout(() => {
      void loadArticles()
    }, delay)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [searchTerm, selectedCategory, reloadKey, t, tErrors])

  return (
    <div className="space-y-8">
      <PageHeader title={t("title")} description={t("description")} />

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="md:col-span-2">
          <Input
            id="article-search"
            label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <FormField id="article-category" label={t("categoryLabel")}>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger id="article-category">
              <SelectValue placeholder={t("allCategories")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allCategories")}</SelectItem>
              {ARTICLE_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {tCat(ARTICLE_CATEGORY_KEY_MAP[cat])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      {/* Articles Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label={t("loadingAria")}>
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      ) : errorMessage ? (
        <ErrorState title={t("loadErrorTitle")} message={errorMessage} onRetry={handleRetry} />
      ) : articles.length === 0 ? (
        <EmptyState
          icon={searchTerm || selectedCategory !== "all" ? Search : BookOpen}
          title={t("emptyTitle")}
          description={searchTerm || selectedCategory !== "all" ? t("emptyFilteredDesc") : t("emptyDefaultDesc")}
          action={
            searchTerm || selectedCategory !== "all" ? (
              <Button variant="outline" onClick={handleClearFilters}>
                {tDoctors("clearFilters")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => {
            const catKey = ARTICLE_CATEGORY_KEY_MAP[article.category]
            const catLabel = catKey ? tCat(catKey) : article.category

            return (
              <Card key={article.id} interactive className="justify-between overflow-hidden pt-0">
                <div>
                  {article.featured_image_url && (
                    <div className="relative w-full h-48 bg-muted overflow-hidden mb-5">
                      <Image
                        src={article.featured_image_url}
                        alt={article.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <CardHeader className={article.featured_image_url ? "" : "pt-6"}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge variant="outline">{catLabel}</Badge>
                      <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                        <Eye className="size-3.5" aria-hidden="true" />
                        {formatNumber(article.view_count ?? 0, locale)}
                      </span>
                    </div>
                    <CardTitle className="line-clamp-2">{article.title}</CardTitle>
                    <CardDescription className="line-clamp-2">{article.excerpt}</CardDescription>
                  </CardHeader>
                </div>
                <CardFooter className="flex-col items-stretch gap-3 pt-4 border-t border-border">
                  {article.author_name && (
                    <p className="text-xs text-muted-foreground">{t("byAuthor", { author: article.author_name })}</p>
                  )}
                  <Button asChild variant="secondary" className="w-full">
                    <Link href={`/health-articles/${article.slug}`}>{t("readArticle")}</Link>
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
