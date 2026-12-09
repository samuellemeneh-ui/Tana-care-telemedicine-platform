import * as React from "react"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  label?: string
  error?: string
  hint?: string
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = React.useId()
    const textareaId = id ?? generatedId
    const errorId = error ? `${textareaId}-error` : undefined
    const hintId = hint && !error ? `${textareaId}-hint` : undefined
    const describedBy = [errorId, hintId, props["aria-describedby"]].filter(Boolean).join(" ") || undefined

    const textareaEl = (
      <textarea
        ref={ref}
        id={textareaId}
        data-slot="textarea"
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={describedBy}
        className={cn(
          "placeholder:text-muted-foreground border-input min-h-24 w-full rounded-lg border bg-card px-3.5 py-2.5 text-base text-foreground shadow-xs transition-[color,box-shadow] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
          className,
        )}
        {...props}
      />
    )

    if (!label && !error && !hint) {
      return textareaEl
    }

    return (
      <div className="space-y-1.5">
        {label && (
          <Label htmlFor={textareaId} className="text-sm font-medium text-foreground">
            {label}
          </Label>
        )}
        {textareaEl}
        {hint && !error && (
          <p id={hintId} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    )
  },
)
Textarea.displayName = "Textarea"

export { Textarea }
