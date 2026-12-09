import fs from "node:fs"
import path from "node:path"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

function loadEnv(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), ".env.local")
  const vars: Record<string, string> = {}
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === "string") vars[k] = v
  }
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

const patientACreds = {
  email: env.RLS_PATIENT_A_EMAIL,
  password: env.RLS_PATIENT_A_PASSWORD,
}
const patientBCreds = {
  email: env.RLS_PATIENT_B_EMAIL,
  password: env.RLS_PATIENT_B_PASSWORD,
}
const doctorCreds = {
  email: env.RLS_DOCTOR_EMAIL,
  password: env.RLS_DOCTOR_PASSWORD,
}

const hasAccountEnv =
  Boolean(supabaseUrl && anonKey) &&
  Boolean(patientACreds.email && patientACreds.password) &&
  Boolean(patientBCreds.email && patientBCreds.password) &&
  Boolean(doctorCreds.email && doctorCreds.password)

async function signInAs(email: string, password: string): Promise<{ client: SupabaseClient; userId: string }> {
  const client = createClient(supabaseUrl!, anonKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error || !data.user) {
    throw new Error(`Failed to sign in test account ${email}: ${error?.message ?? "unknown error"}`)
  }
  return { client, userId: data.user.id }
}

describe.skipIf(!hasAccountEnv)("Multi-account RLS isolation & privilege escalation tests", () => {
  let patientA: { client: SupabaseClient; userId: string }
  let patientB: { client: SupabaseClient; userId: string }
  let doctor: { client: SupabaseClient; userId: string }

  let createdHistoryId: string | null = null
  let createdAppointmentId: string | null = null
  let createdPrescriptionId: string | null = null

  beforeAll(async () => {
    patientA = await signInAs(patientACreds.email!, patientACreds.password!)
    patientB = await signInAs(patientBCreds.email!, patientBCreds.password!)
    doctor = await signInAs(doctorCreds.email!, doctorCreds.password!)

    // Patient A creates a medical history record
    const histRes = await patientA.client
      .from("medical_history")
      .insert({
        patient_id: patientA.userId,
        condition_name: "RLS Test Condition",
        status: "active",
        diagnosis_date: "2026-12-01",
      })
      .select("id")
      .single()
    if (histRes.error) throw histRes.error
    createdHistoryId = histRes.data.id

    // Patient A books an appointment with Doctor
    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]
    const apptRes = await patientA.client
      .from("appointments")
      .insert({
        patient_id: patientA.userId,
        doctor_id: doctor.userId,
        appointment_date: futureDate,
        start_time: "10:00",
        end_time: "10:30",
        status: "scheduled",
        appointment_type: "video",
        reason_for_visit: "RLS isolation test",
        cost_birr: 500,
      })
      .select("id")
      .single()
    if (apptRes.error) throw apptRes.error
    createdAppointmentId = apptRes.data.id

    // Doctor creates a prescription for Patient A's appointment
    const rxRes = await doctor.client
      .from("prescriptions")
      .insert({
        appointment_id: createdAppointmentId,
        patient_id: patientA.userId,
        doctor_id: doctor.userId,
        medication_name: "Amoxicillin",
        dosage: "500mg",
        frequency: "Three times daily",
        duration_days: 7,
      })
      .select("id")
      .single()
    if (rxRes.error) throw rxRes.error
    createdPrescriptionId = rxRes.data.id
  })

  afterAll(async () => {
    if (createdPrescriptionId) {
      await doctor?.client.from("prescriptions").delete().eq("id", createdPrescriptionId)
    }
    if (createdAppointmentId) {
      await patientA?.client
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", createdAppointmentId)
    }
    if (createdHistoryId) {
      await patientA?.client.from("medical_history").delete().eq("id", createdHistoryId)
    }
  })

  it("blocks Patient B from reading Patient A's appointments, medical history, and prescriptions", async () => {
    const apptRead = await patientB.client.from("appointments").select("id").eq("id", createdAppointmentId!)
    expect(apptRead.error).toBeNull()
    expect(apptRead.data).toEqual([])

    const histRead = await patientB.client.from("medical_history").select("id").eq("id", createdHistoryId!)
    expect(histRead.error).toBeNull()
    expect(histRead.data).toEqual([])

    const rxRead = await patientB.client.from("prescriptions").select("id").eq("id", createdPrescriptionId!)
    expect(rxRead.error).toBeNull()
    expect(rxRead.data).toEqual([])

    const profileRead = await patientB.client.from("users").select("id").eq("id", patientA.userId)
    expect(profileRead.error).toBeNull()
    expect(profileRead.data).toEqual([])
  })

  it("allows Patient A to read their own appointment, medical history, and prescription", async () => {
    const apptRead = await patientA.client.from("appointments").select("id").eq("id", createdAppointmentId!)
    expect(apptRead.data?.length).toBe(1)

    const histRead = await patientA.client.from("medical_history").select("id").eq("id", createdHistoryId!)
    expect(histRead.data?.length).toBe(1)

    const rxRead = await patientA.client.from("prescriptions").select("id").eq("id", createdPrescriptionId!)
    expect(rxRead.data?.length).toBe(1)
  })

  it("allows Doctor to read only assigned patients and blocks access to unrelated Patient B", async () => {
    const ownPatientUser = await doctor.client
      .from("users")
      .select("id,first_name,last_name")
      .eq("id", patientA.userId)
    expect(ownPatientUser.error).toBeNull()
    expect(ownPatientUser.data?.length).toBe(1)

    const unrelatedPatientUser = await doctor.client
      .from("users")
      .select("id,first_name,last_name")
      .eq("id", patientB.userId)
    expect(unrelatedPatientUser.error).toBeNull()
    expect(unrelatedPatientUser.data).toEqual([])

    // Doctor cannot write a prescription for Patient B without an appointment
    const invalidRx = await doctor.client.from("prescriptions").insert({
      appointment_id: createdAppointmentId!,
      patient_id: patientB.userId,
      doctor_id: doctor.userId,
      medication_name: "Unauthorized",
      dosage: "10mg",
      frequency: "Once",
    })
    expect(invalidRx.error).not.toBeNull()
  })

  it("blocks self-assigning admin role and blocks doctors from setting their own verified flag", async () => {
    const patientEscalate = await patientA.client
      .from("users")
      .update({ user_type: "admin" })
      .eq("id", patientA.userId)
    expect(patientEscalate.error).not.toBeNull()

    const doctorEscalate = await doctor.client
      .from("users")
      .update({ user_type: "admin" })
      .eq("id", doctor.userId)
    expect(doctorEscalate.error).not.toBeNull()

    const selfVerify = await doctor.client
      .from("doctors")
      .update({ is_verified: true })
      .eq("id", doctor.userId)
    expect(selfVerify.error).not.toBeNull()

    const selfRating = await doctor.client
      .from("doctors")
      .update({ rating: 5.0, total_consultations: 999 })
      .eq("id", doctor.userId)
    expect(selfRating.error).not.toBeNull()
  })
})
