import fs from "node:fs"
import path from "node:path"
import { createClient } from "@supabase/supabase-js"
import { describe, expect, it } from "vitest"

function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local")
  const vars: Record<string, string> = { ...process.env } as Record<string, string>
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([^#=]+)=(.*)$/)
      if (m) vars[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "")
    }
  }
  return vars
}

const env = loadEnv()
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY

describe("Live Supabase anonymous RLS & helper restrictions", () => {
  it("has Supabase URL and anon key configured", () => {
    expect(supabaseUrl).toBeTruthy()
    expect(anonKey).toBeTruthy()
  })

  it("blocks anon from reading users, appointments, medical_history, and prescriptions", async () => {
    const anon = createClient(supabaseUrl!, anonKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    for (const table of ["users", "appointments", "medical_history", "prescriptions"] as const) {
      const { data, error } = await anon.from(table).select("id").limit(5)
      expect(error, `anon SELECT on ${table} returned unexpected error`).toBeNull()
      expect(data).toEqual([])
    }
  })

  it("revokes EXECUTE on RLS security helper RPCs from anon", async () => {
    const anon = createClient(supabaseUrl!, anonKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const dummyId = "00000000-0000-0000-0000-000000000000"

    const adminRpc = await anon.rpc("is_admin")
    expect(adminRpc.error).not.toBeNull()

    const docPatientRpc = await anon.rpc("is_doctor_for_patient", { p_patient_id: dummyId })
    expect(docPatientRpc.error).not.toBeNull()

    const apptParticipantRpc = await anon.rpc("is_appointment_participant", { p_appointment_id: dummyId })
    expect(apptParticipantRpc.error).not.toBeNull()
  })
})
