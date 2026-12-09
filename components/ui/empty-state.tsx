import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyStateIllustration } from "@/components/illustrations"

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  showIllustration?: boolean
  className?: string
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  showIllustration = true,
  className,
}: EmptyStateProps) {
  return (
    <Card className={cn("border-dashed", className)}>
      <CardContent className="flex flex-col items-center justify-center text-center py-12 px-6 gap-4">
        {showIllustration ? (
          <EmptyStateIllustration />
        ) : Icon ? (
          <div className="size-12 rounded-full bg-accent text-accent-foreground flex items-center justify-center">
            <Icon className="size-6" aria-hidden="true" />
          </div>
        ) : null}
        <div className="space-y-1.5 max-w-md">
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
        {action && <div className="pt-1">{action}</div>}
      </CardContent>
    </Card>
  )
}

export { EmptyState }
