import type React from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AppShell } from "@/components/app-shell"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?next=/admin")
  }

  const { data: userRow } = await supabase.from("users").select("user_type").eq("id", user.id).maybeSingle()

  if (userRow?.user_type !== "admin") {
    redirect("/dashboard")
  }

  return <AppShell>{children}</AppShell>
}
