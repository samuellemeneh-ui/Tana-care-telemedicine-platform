# Testing Strategy for TanaCare

## Test Types

### Unit Tests
Testing individual functions and domain logic (`tests/unit/*.test.ts`):
\`\`\`bash
npm run test:unit
\`\`\`

**Test Coverage Areas:**
- Addis Ababa (`Africa/Addis_Ababa`, UTC+03:00) booking conversion, slot computation, and lifecycle transitions (`tests/unit/booking.test.ts`)
- Locale/theme resolution and preference persistence (`tests/unit/preferences.test.ts`)

### Row-Level Security (RLS) Tests
Verifying Supabase PostgreSQL RLS enforcement against a live project (`tests/rls/*.test.ts`):
\`\`\`bash
npm run test:rls
\`\`\`

**Test Scenarios:**
- Anonymous users cannot query `users`, `appointments`, `medical_history`, or `prescriptions`, nor execute `SECURITY DEFINER` RLS helpers (`tests/rls/anon-rls.test.ts`)
- Cross-patient isolation (Patient A cannot read Patient B's appointments, medical history, or prescriptions), doctor-patient scoping, and privilege escalation prevention (`tests/rls/rls.test.ts`, requires `RLS_PATIENT_A_*`, `RLS_PATIENT_B_*`, `RLS_DOCTOR_*` in `.env.local`)

### Internationalization (i18n) Check
Verifying key symmetry across `en`, `am`, and `om` and ensuring zero hardcoded UI strings:
\`\`\`bash
npm run i18n:check
\`\`\`

### End-to-End Tests
Smoke & UI verification with Playwright (`tests/e2e/`):
\`\`\`bash
npm run test:e2e
\`\`\`

## Manual Testing Checklist

### Authentication
- [ ] Patient sign up
- [ ] Doctor sign up
- [ ] Email confirmation
- [ ] Login with valid credentials
- [ ] Login with invalid credentials
- [ ] Password reset
- [ ] Logout

### Doctor Management
- [ ] Create doctor profile
- [ ] Edit doctor profile
- [ ] Upload profile picture
- [ ] Set specialization
- [ ] Set consultation fee
- [ ] Add qualifications

### Availability
- [ ] Set weekly hours
- [ ] Set time slot duration
- [ ] Set max slots per day
- [ ] Disable specific days
- [ ] Update availability

### Appointments
- [ ] Search doctors
- [ ] Filter by specialization
- [ ] View doctor profile
- [ ] Select appointment date
- [ ] Select time slot
- [ ] Choose consultation type
- [ ] Submit appointment
- [ ] Cancel appointment
- [ ] View appointment history

### Health Articles
- [ ] View article list
- [ ] Search articles
- [ ] Filter by category
- [ ] Read article
- [ ] Share article

### Reviews
- [ ] Leave review after appointment
- [ ] Submit anonymous review
- [ ] Rate doctor
- [ ] View doctor reviews
- [ ] See rating updates

## Performance Testing

### Metrics to Track
- Page load time < 3 seconds
- API response time < 500ms
- Search results < 1 second
- Database queries optimized

### Load Testing
- Simulate 100+ concurrent users
- Test peak hours
- Monitor server performance
- Identify bottlenecks

## Security Testing

### Areas to Test
- SQL injection attempts
- XSS vulnerability checks
- CSRF protection
- RLS policy enforcement
- Authentication bypass attempts
- Rate limiting

### Tools
- OWASP ZAP
- Burp Suite
- Manual penetration testing
