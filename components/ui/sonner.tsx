"use client"

import { Toaster as SonnerToaster, toast } from "sonner"

function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      toastOptions={{
        classNames: {
          toast: "bg-card text-card-foreground border border-border shadow-md rounded-xl font-sans",
          title: "text-sm font-semibold text-foreground",
          description: "text-sm text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-muted text-muted-foreground",
          error: "border-destructive/40 bg-destructive-surface text-destructive",
          success: "border-status-completed-border bg-success-surface text-success-foreground",
        },
      }}
    />
  )
}

export { Toaster, toast }
