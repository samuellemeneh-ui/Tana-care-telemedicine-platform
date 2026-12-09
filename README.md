# TanaCare - Telemedicine Platform

A comprehensive web-based telemedicine platform designed to bridge healthcare access gaps in Ethiopia by enabling patients to consult with qualified doctors via video, audio, or chat from anywhere.

## Features

### For Patients
- **Find Doctors**: Browse verified healthcare professionals by specialization
- **Book Appointments**: Real-time appointment scheduling with available time slots
- **Multiple Consultation Modes**: Video calls, audio calls, or text chat
- **Medical Records**: Maintain and track personal medical history
- **Health Resources**: Access educational articles and health tips
- **Leave Reviews**: Rate doctors and share consultation feedback

### For Doctors
- **Profile Management**: Set qualifications, specialization, and consultation fees
- **Availability Management**: Define working hours and time slots
- **Appointment Management**: View and manage patient consultations
- **Professional Stats**: Track ratings, consultations, and patient feedback

### For Admins
- **Dashboard**: Monitor platform activity
- **Doctor Verification**: Verify and manage doctor profiles
- **User Management**: Manage patients and providers
- **Content Moderation**: Moderate health articles and reviews

## Technology Stack

### Frontend
- **Next.js 16** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS v4** - Utility-first styling
- **shadcn/ui** - Pre-built UI components
- **SWR** - Data fetching and caching

### Backend
- **Supabase** - PostgreSQL database with authentication
- **Row-Level Security (RLS)** - Data access control
- **Server Actions** - Secure server-side operations
- **Vercel** - Deployment platform

### Real-time Communication
- **WebRTC** - For video/audio calls (stub implementation)
- **Socket.io** - For real-time chat (stub implementation)

## Project Structure

\`\`\`
/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Landing page
│   ├── globals.css             # Global styles
│   ├── auth/                   # Authentication pages
│   │   ├── login/
│   │   ├── sign-up/
│   │   └── sign-up-success/
│   ├── dashboard/              # User dashboards
│   │   ├── page.tsx
│   │   ├── doctor/
│   │   ├── appointments/
│   │   └── medical-history/
│   ├── doctors/                # Doctor browsing & booking
│   ├── health-articles/        # Health education hub & [slug] detail pages
│   ├── admin/                  # Admin verification & moderation console
│   ├── api/                    # REST API Route Handlers (Zod-validated)
│   └── appointments/           # Consultation rooms
├── lib/
│   ├── supabase/               # Supabase client setup
│   ├── api/                    # API utilities, HTTP helpers & booking service
│   ├── booking.ts              # UTC/Africa/Addis_Ababa slot & status transition logic
│   ├── types/                  # TypeScript types
│   └── constants.ts            # App constants
├── components/
│   └── ui/                     # shadcn components
├── scripts/
│   ├── 001_create_tables.sql   # Database schema
│   ├── 002_create_profile_trigger.sql
│   ├── 003_foundation_auth_rls.sql
│   ├── 004_fix_rls_recursion.sql
│   ├── 005_user_preferences.sql
│   ├── 006_phase2_core_flows.sql
│   └── check-i18n.mjs          # Locale key parity & hardcoded UI string check
├── i18n/                       # next-intl cookie locale config & request loader
├── messages/                   # Translation dictionaries (en, am, om)
└── proxy.ts                    # Auth session & route protection proxy
\`\`\`

## Database Schema

### Core Tables
- **users** - User profiles (extends Supabase auth.users)
- **doctors** - Doctor profiles with specialization and ratings
- **doctor_availability** - Working hours and time slots
- **appointments** - Consultation bookings
- **medical_history** - Patient health records
- **prescriptions** - Digital prescriptions
- **health_articles** - Blog posts and health tips
- **reviews** - Doctor ratings and feedback

All tables have Row-Level Security (RLS) enabled for data protection.

## Installation & Setup

### Prerequisites
- Node.js 18+
- Supabase project
- Vercel account (for deployment)

### Local Development

1. **Clone the repository**
\`\`\`bash
git clone <repository-url>
cd tanaca-re
\`\`\`

2. **Install dependencies**
\`\`\`bash
npm install
\`\`\`

3. **Setup Supabase**
- Create a Supabase project
- Run database migration scripts in order:
  - `001_create_tables.sql`
  - `002_create_profile_trigger.sql`
  - `003_foundation_auth_rls.sql`
  - `004_fix_rls_recursion.sql`
  - `005_user_preferences.sql`
  - `006_phase2_core_flows.sql`

4. **Configure environment variables**
Copy `.env.example` to `.env.local` and fill in your Supabase keys:
\`\`\`
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000/auth/callback
\`\`\`

5. **Run the development server**
\`\`\`bash
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Migration

The database schema is version-controlled in the `scripts/` folder:

1. **001_create_tables.sql**
   - Creates all core tables
   - Enables Row-Level Security (RLS)
   - Creates security policies
   - Creates performance indexes

2. **002_create_profile_trigger.sql**
   - Auto-creates user profiles on signup
   - Captures user metadata

3. **003_foundation_auth_rls.sql**
   - Enforces `patient`/`doctor`-only self-signup and blocks client role escalation to `admin`
   - Auto-creates `doctors` rows on doctor signup
   - Adds `UPDATE`/`DELETE` RLS policies on `doctor_availability` and `medical_history`, and `INSERT`/`UPDATE`/`DELETE` on `prescriptions`
   - Adds safe public views (`public_doctor_profiles`, `appointment_doctor_profiles`, `public_article_authors`) so emails and phone numbers stay private

4. **004_fix_rls_recursion.sql**
   - Breaks the RLS policy loop between `public.users` and `public.appointments` using narrow `SECURITY DEFINER` boolean helper functions (`is_admin`, `is_doctor_for_patient`, `is_appointment_participant`, `is_doctor_appointment_for_patient`) with `EXECUTE` revoked from `anon`

5. **005_user_preferences.sql**
   - Adds `preferred_language` (`en`, `am`, `om`) and `preferred_theme` (`light`, `dark`, `system`) to `public.users` with self-update RLS policies and signup metadata support

6. **006_phase2_core_flows.sql**
   - Adds `scheduled_start_utc` / `scheduled_end_utc` (`timestamptz`) on `public.appointments` with `Africa/Addis_Ababa` backfill and partial unique indexes preventing double-booking
   - Updates appointment statuses (`pending`, `confirmed`, `scheduled`, `ongoing`, `completed`, `cancelled`, `no-show`)
   - Adds `verification_status`, `verification_notes`, and `submitted_for_verification_at` to `public.doctors` and tightens doctor trigger protections
   - Adds `increment_article_view(p_slug text)` RPC for atomic view counting

To run migrations, execute the SQL files in order using the Supabase SQL editor or programmatically.

## API Routes & Server Actions

### Doctors API
- `GET /api/doctors` - List verified doctors (`specialization`, `search`, `page`, `limit`)
- `GET /api/doctors/:doctorId` - Get verified doctor details, availability, and reviews
- `POST /api/doctors` - Create or submit doctor profile (`doctor` role required)
- `PUT /api/doctors/:doctorId` - Update own doctor profile

### Appointments API
- `GET /api/appointments` - List authenticated user's appointments (`status`, `page`, `limit`)
- `POST /api/appointments` - Book appointment (UTC + `Africa/Addis_Ababa` validation and double-booking protection)
- `GET /api/appointments/:appointmentId` - Get appointment details (participant or admin only)
- `PUT /api/appointments/:appointmentId` - Update appointment status (`pending`, `confirmed`, `completed`, `cancelled`, `no-show`) or consultation notes
- `GET /api/appointments/slots/:doctorId?date=YYYY-MM-DD` - Get available `Africa/Addis_Ababa` slots and UTC windows

### Health Articles API
- `GET /api/health-articles` - List published articles (`category`, `search`, `page`, `limit`)
- `GET /api/health-articles/:slug` - Get published article content and increment `view_count`

## Authentication Flow

1. **Sign Up**: User creates account with email/password
2. **Email Verification**: Supabase sends confirmation link
3. **Profile Creation**: Trigger auto-creates user profile
4. **Role Assignment**: User type (patient/doctor) set at signup
5. **Access Control**: RLS policies enforce user access

## Security Features

### Row-Level Security (RLS)
All tables use PostgreSQL RLS to ensure:
- Users can only access their own data
- Doctors can manage their profiles
- Admins have elevated permissions
- Patients cannot access other users' medical records

### Authentication
- Email/password authentication via Supabase Auth
- JWT tokens for session management
- Middleware protects authenticated routes
- Secure server-side operations via Server Actions

### Data Encryption
- All data transmitted via HTTPS
- Passwords hashed by Supabase
- Sensitive data protected by RLS

## Deployment

### Deploy to Vercel

1. **Push to GitHub**
\`\`\`bash
git push origin main
\`\`\`

2. **Import to Vercel**
- Go to vercel.com
- Import your GitHub repository
- Add environment variables
- Deploy

### Environment Variables for Production
\`\`\`
NEXT_PUBLIC_SUPABASE_URL=production_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=production_key
\`\`\`

## Future Enhancements

### Phase 2
- WebRTC video call implementation
- Real-time chat system
- Payment integration
- SMS notifications
- Mobile app (React Native)

### Phase 3
- AI-powered symptom checker
- Prescription fulfillment integration
- Insurance claims management
- Advanced analytics dashboard
- Multi-language support

## Testing

### Unit Tests (to be added)
\`\`\`bash
npm run test
\`\`\`

### E2E Tests (to be added)
\`\`\`bash
npm run test:e2e
\`\`\`

### Manual Testing Checklist
- [ ] Sign up flow for patients
- [ ] Sign up flow for doctors
- [ ] Doctor profile creation
- [ ] Availability scheduling
- [ ] Doctor search and filtering
- [ ] Appointment booking
- [ ] Appointment management
- [ ] Health article browsing
- [ ] Review submission

## CI/CD Pipeline (GitHub Actions)

Create `.github/workflows/deploy.yml`:
\`\`\`yaml
name: Deploy to Vercel
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: vercel/action@main
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
\`\`\`

## Monitoring & Analytics

- **Error Tracking**: Vercel Error Reports
- **Performance**: Vercel Analytics
- **Database Logs**: Supabase Logs
- **User Analytics**: Implement using Vercel Analytics

## Support & Contribution

For issues or contributions:
1. Create an issue with detailed description
2. Submit pull requests to the develop branch
3. Follow code style guidelines
4. Write tests for new features

## License

MIT License - See LICENSE file for details

## Contact

For questions or support, contact: support@tanacare.com

---

**TanaCare**: Bringing Healthcare to Ethiopia, One Consultation at a Time
