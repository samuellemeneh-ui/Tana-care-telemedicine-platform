import type React from "react"
import { AppShell } from "@/components/app-shell"

export default function DoctorsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AppShell allowPublic>{children}</AppShell>
}
