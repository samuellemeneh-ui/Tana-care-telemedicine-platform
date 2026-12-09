"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { AlertCircle, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  retryLabel?: string
  secondaryAction?: React.ReactNode
  className?: string
}

function ErrorState({
  title,
  message,
  onRetry,
  retryLabel,
  secondaryAction,
  className,
}: ErrorStateProps) {
  const tErrors = useTranslations("errors")
  const tCommon = useTranslations("common")

  return (
    <Card role="alert" className={cn("border-destructive/30 bg-destructive-surface/40", className)}>
      <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-6 px-6">
        <div className="flex items-start gap-3.5">
          <div className="size-10 rounded-full bg-destructive/15 text-destructive flex items-center justify-center shrink-0">
            <AlertCircle className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">{title ?? tErrors("generic")}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{message}</p>
          </div>
        </div>
        {(onRetry || secondaryAction) && (
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {onRetry && (
              <Button variant="outline" onClick={onRetry} className="flex-1 sm:flex-none">
                <RefreshCw className="size-4" aria-hidden="true" />
                {retryLabel ?? tCommon("retry")}
              </Button>
            )}
            {secondaryAction}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { ErrorState }
