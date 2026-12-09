export type UserType = "patient" | "doctor" | "admin"
export type DoctorVerificationStatus = "unsubmitted" | "pending" | "verified" | "rejected"
export type AppointmentStatus = "pending" | "confirmed" | "scheduled" | "ongoing" | "completed" | "cancelled" | "no-show"
export type AppointmentType = "video" | "audio" | "chat"

export interface User {
  id: string
  email: string
  user_type: UserType
  first_name: string
  last_name: string
  phone_number?: string
  profile_picture_url?: string
  bio?: string
  preferred_language?: "en" | "am" | "om"
  preferred_theme?: "light" | "dark" | "system"
  created_at: string
  updated_at: string
}

export interface Doctor {
  id: string
  user_id: string
  license_number: string | null
  specialization: string | null
  experience_years: number | null
  qualification: string | null
  consultation_fee_birr: number | null
  is_verified: boolean
  verification_status?: DoctorVerificationStatus
  verification_notes?: string | null
  submitted_for_verification_at?: string | null
  is_active: boolean
  rating: number
  total_consultations: number
  response_time_minutes: number | null
  languages: string[] | null
  certifications: string[] | null
  bio_extended: string | null
  created_at: string
  updated_at: string
}

export interface Appointment {
  id: string
  patient_id: string
  doctor_id: string
  appointment_date: string
  start_time: string
  end_time: string
  scheduled_start_utc?: string | null
  scheduled_end_utc?: string | null
  status: AppointmentStatus
  appointment_type: AppointmentType
  reason_for_visit: string
  notes?: string
  cost_birr: number
  payment_status: "pending" | "completed" | "refunded"
  consultation_notes?: string
  prescriptions?: Record<string, unknown>[]
  created_at: string
  updated_at: string
}

export interface HealthArticle {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string
  category: string
  featured_image_url?: string
  author_id: string
  is_published: boolean
  published_at?: string
  view_count: number
  created_at: string
  updated_at: string
}

export interface Review {
  id: string
  appointment_id: string
  patient_id: string
  doctor_id: string
  rating: number
  comment: string
  is_anonymous: boolean
  created_at: string
}
