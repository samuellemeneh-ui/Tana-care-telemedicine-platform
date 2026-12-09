import type React from "react"
import { MarketingShell } from "@/components/marketing-shell"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <MarketingShell>{children}</MarketingShell>
}
