// Canonical Doctor Specializations (stored in DB) mapped to translation keys
export const DOCTOR_SPECIALIZATIONS = [
  "General Practitioner",
  "Cardiology",
  "Dermatology",
  "Psychiatry",
  "Orthopedics",
  "Pediatrics",
  "Obstetrics & Gynecology",
  "Neurology",
  "Oncology",
  "Pulmonology",
  "Gastroenterology",
  "Endocrinology",
  "Rheumatology",
  "Nephrology",
  "Urology",
] as const

export const SPECIALIZATION_KEY_MAP: Record<string, string> = {
  "General Practitioner": "generalPractitioner",
  Cardiology: "cardiology",
  Dermatology: "dermatology",
  Psychiatry: "psychiatry",
  Orthopedics: "orthopedics",
  Pediatrics: "pediatrics",
  "Obstetrics & Gynecology": "obstetricsGynecology",
  Neurology: "neurology",
  Oncology: "oncology",
  Pulmonology: "pulmonology",
  Gastroenterology: "gastroenterology",
  Endocrinology: "endocrinology",
  Rheumatology: "rheumatology",
  Nephrology: "nephrology",
  Urology: "urology",
}

// Appointment Types
export const APPOINTMENT_TYPES = [
  { id: "video", labelKey: "video", icon: "video" },
  { id: "audio", labelKey: "audio", icon: "phone" },
  { id: "chat", labelKey: "chat", icon: "message" },
] as const

// Health Article Categories (canonical DB values mapped to translation keys)
export const ARTICLE_CATEGORIES = [
  "Preventive Care",
  "Disease Management",
  "Wellness Tips",
  "Nutrition",
  "Mental Health",
  "Women's Health",
  "Child Health",
  "Pandemic News",
  "General Health",
] as const

export const ARTICLE_CATEGORY_KEY_MAP: Record<string, string> = {
  "Preventive Care": "preventiveCare",
  "Disease Management": "diseaseManagement",
  "Wellness Tips": "wellnessTips",
  Nutrition: "nutrition",
  "Mental Health": "mentalHealth",
  "Women's Health": "womensHealth",
  "Child Health": "childHealth",
  "Pandemic News": "pandemicNews",
  "General Health": "generalHealth",
}

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const

export const DAY_KEY_MAP: Record<string, string> = {
  Monday: "monday",
  Tuesday: "tuesday",
  Wednesday: "wednesday",
  Thursday: "thursday",
  Friday: "friday",
  Saturday: "saturday",
  Sunday: "sunday",
}
