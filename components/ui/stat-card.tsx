import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

interface StatCardProps {
  label: string
  value: string | number
  helper?: string
  icon?: LucideIcon
  tone?: "primary" | "secondary" | "gold"
  isLoading?: boolean
  className?: string
}

const toneStyles = {
  primary: "bg-primary/10 text-primary",
  secondary: "bg-accent text-accent-foreground",
  gold: "bg-gold-surface text-gold-foreground",
}

function StatCard({ label, value, helper, icon: Icon, tone = "primary", isLoading = false, className }: StatCardProps) {
  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-3 w-36" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardContent className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
          {helper && <p className="text-xs text-muted-foreground">{helper}</p>}
        </div>
        {Icon && (
          <div className={cn("size-11 rounded-xl flex items-center justify-center shrink-0", toneStyles[tone])}>
            <Icon className="size-5" aria-hidden="true" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { StatCard }
