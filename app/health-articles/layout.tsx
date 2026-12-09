import type React from "react"
import { AppShell } from "@/components/app-shell"

export default function HealthArticlesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AppShell allowPublic>{children}</AppShell>
}
