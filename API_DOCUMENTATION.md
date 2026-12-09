# TanaCare Telemedicine Platform — API Documentation

## Overview
TanaCare exposes Next.js App Router REST endpoints under `/api/*` backed by Supabase PostgreSQL + Row-Level Security (RLS) and validated with Zod.

- **Timezone convention**: Appointment timestamps are stored in UTC (`scheduled_start_utc`, `scheduled_end_utc`) alongside `Africa/Addis_Ababa` (UTC+03:00, no DST) local date/time (`appointment_date`, `start_time`, `end_time`).
- **Cache policy**: All `/api/*` responses include `Cache-Control: no-store`.

---

## Authentication
Protected endpoints authenticate requests using Supabase SSR cookies (`supabase.auth.getUser()`).
Unauthenticated calls return `401 Unauthorized`:
```json
{
  "error": "Authentication required",
  "code": "UNAUTHORIZED"
}
```

---

## Endpoints

### Doctors

#### `GET /api/doctors`
List verified, active doctors from `public_doctor_profiles`.
- **Query Parameters**:
  - `specialization` (optional): Filter by medical specialty
  - `search` (optional): Filter by doctor name or specialty
  - `page` (optional, default `1`)
  - `limit` (optional, default `20`, max `100`)
- **Response (`200 OK`)**:
```json
{
  "doctors": [
    {
      "id": "uuid",
      "first_name": "Abebe",
      "last_name": "Bikila",
      "specialization": "Cardiology",
      "consultation_fee_birr": 500,
      "rating": 4.8,
      "total_consultations": 45,
      "is_verified": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 12,
    "pages": 1
  }
}
```

#### `GET /api/doctors/:doctorId`
Get details for a verified doctor (or own profile if signed in as that doctor/admin), including active weekly availability and recent reviews.
- **Response (`200 OK`)**: `{ doctor, availability, reviews }`
- **Errors**: `400` invalid UUID, `404` doctor not found.

#### `POST /api/doctors`
Create or update the authenticated doctor's profile (`doctor` role required). `is_verified` cannot be set by the client; pass `submit_for_verification: true` to move `verification_status` to `"pending"`.
- **Body**:
```json
{
  "specialization": "Cardiology",
  "license_number": "ET-MOH-123456",
  "experience_years": 8,
  "consultation_fee_birr": 500,
  "qualification": "MD, Internal Medicine",
  "bio_extended": "Specialist physician based in Addis Ababa.",
  "submit_for_verification": true
}
```
- **Response (`201 Created`)**: `{ doctor }`
- **Errors**: `400` validation failure, `401` unauthenticated, `403` non-doctor user.

#### `PUT /api/doctors/:doctorId`
Update an existing doctor profile (own `doctorId` or `admin`). Supports partial updates from the schema above (all fields optional) and strictly rejects unrecognized/privileged fields such as `is_verified`.
- **Response (`200 OK`)**: `{ doctor }`
- **Errors**: `400` validation error, `401` unauthenticated, `403` forbidden, `404` profile not found.

---

### Appointments

#### `GET /api/appointments`
List authenticated user's appointments (patients see their bookings, doctors see their consultations, admins see all).
- **Query Parameters**:
  - `status` (optional): `pending | confirmed | scheduled | ongoing | completed | cancelled | no-show`
  - `page` (optional, default `1`)
  - `limit` (optional, default `20`, max `100`)
- **Response (`200 OK`)**: `{ appointments, pagination }`

#### `POST /api/appointments`
Create a new appointment with server-side `Africa/Addis_Ababa` working-hours validation, UTC overlap detection, and DB partial unique index enforcement against double-booking.
- **Body**:
```json
{
  "doctor_id": "uuid",
  "appointment_date": "2027-06-15",
  "start_time": "10:00",
  "appointment_type": "video",
  "reason_for_visit": "Follow-up blood pressure check"
}
```
- **Response (`201 Created`)**: `{ appointment }` (created with `status: "pending"`, `scheduled_start_utc`, and `scheduled_end_utc`)
- **Errors**:
  - `400` invalid date/time, past slot, self-booking, or outside doctor availability
  - `401` unauthenticated
  - `404` verified doctor not found
  - `409` slot already booked (`code: "SLOT_CONFLICT"`)

#### `GET /api/appointments/:appointmentId`
Get a single appointment (patient, assigned doctor, or admin only).
- **Response (`200 OK`)**: `{ appointment }`
- **Errors**: `400` invalid UUID, `401` unauthenticated, `403` forbidden, `404` not found.

#### `PUT /api/appointments/:appointmentId`
Transition appointment lifecycle status and optionally update `consultation_notes` (doctor/admin only for notes).
- **Body**:
```json
{
  "status": "confirmed",
  "consultation_notes": "Vitals reviewed via video call."
}
```
- **Allowed Transitions**:
  - `patient`: active appointment -> `cancelled`
  - `doctor`: `pending` -> `confirmed | cancelled | no-show | completed`; `confirmed | scheduled | ongoing` -> `completed | cancelled | no-show`
  - `admin`: any non-terminal state -> any target status
- **Response (`200 OK`)**: `{ appointment }`
- **Errors**: `400` validation failure, `401` unauthenticated, `403` forbidden, `404` not found, `409` invalid transition (`code: "INVALID_TRANSITION"`).

#### `GET /api/appointments/slots/:doctorId`
Compute unbooked future appointment slots for a verified doctor on a given local date (`Africa/Addis_Ababa`).
- **Query Parameters**:
  - `date` (required): `YYYY-MM-DD`
  - `duration` (optional): slot length in minutes (`10`–`180`, defaults to doctor's configured `slot_duration_minutes` or `30`)
- **Response (`200 OK`)**:
```json
{
  "doctor_id": "uuid",
  "date": "2027-06-15",
  "timezone": "Africa/Addis_Ababa",
  "slots": [
    {
      "start_time": "09:00",
      "end_time": "09:30",
      "start_utc": "2027-06-15T06:00:00.000Z",
      "end_utc": "2027-06-15T06:30:00.000Z"
    }
  ]
}
```
- **Errors**: `400` invalid UUID or date format, `404` verified doctor not found.

---

### Health Articles

#### `GET /api/health-articles`
List published health education articles (`is_published = true`).
- **Query Parameters**: `category`, `search`, `page` (default `1`), `limit` (default `10`, max `50`).
- **Response (`200 OK`)**: `{ articles, pagination }`

#### `GET /api/health-articles/:slug`
Fetch a published health article by slug and increment `view_count` via `increment_article_view`.
- **Response (`200 OK`)**: `{ article }`
- **Errors**: `400` invalid slug, `404` article not found.

---

## Error Responses
Errors return a JSON payload with `error`, optional `code`, and optional Zod `issues`:
```json
{
  "error": "This time slot has already been booked",
  "code": "SLOT_CONFLICT"
}
```
HTTP status codes used: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`.
