# CORSA Business

**Discover local businesses. Explore services. Book appointments online.**

CORSA Business is a bilingual business-discovery and appointment-booking platform built with Next.js and Firebase. It gives customers a way to find businesses and manage appointments, while business owners manage their profiles, services, staff, schedules, bookings and customer communication from a dashboard.

The platform is designed with Cameroon in mind and supports English and French experiences.

- **Live application:** https://corsa-business.vercel.app
- **Repository:** https://github.com/roschebori14/Corsa-business-
- **Production hosting:** Vercel

---

## Contents

- [What the platform does](#what-the-platform-does)
- [Technology](#technology)
- [Application areas](#application-areas)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [External services](#external-services)
- [Database and security](#database-and-security)
- [Development commands](#development-commands)
- [Testing and deployment](#testing-and-deployment)
- [Scheduled reminders](#scheduled-reminders)
- [Project structure](#project-structure)
- [Operational notes](#operational-notes)

## What the platform does

### For customers
- Browse a public directory of businesses and discover services.
- Explore business profiles and public booking pages.
- Book appointments using the business's available schedule.
- Receive a private booking-management link to view, cancel or reschedule an eligible booking.
- Create a customer account with verified email to view matching booking history across businesses.
- Use the English or French experience.

### For business owners
- Register a business and create a public profile.
- Manage business information, services, booking rules and assistant responses.
- Manage staff profiles and each staff member's weekly working hours.
- View bookings in a seven-day calendar and assign staff to appointments.
- Manage pending and confirmed bookings from the dashboard.
- Configure customer-facing payment options where supported.
- Enable browser push notifications when VAPID is configured.

### For platform administration
- Review and manage business accounts from the super-admin area.
- Configure trial periods and subscription status.
- Apply subscription extensions after payment verification.
- Monitor application health through the protected health endpoint.

## Technology

| Area | Technology |
|---|---|
| Application framework | Next.js 16 |
| UI | React 19 |
| Language | JavaScript (ES modules) |
| Database | Firebase Realtime Database |
| Server-side database access | Firebase Admin SDK |
| Authentication and sessions | JWT using jose, bcryptjs |
| AI assistant | Google Gemini API |
| Image hosting | Cloudinary |
| Business payments | Fapshi integration |
| Email | Resend |
| Browser notifications | Web Push with VAPID |
| Hosting and scheduled functions | Vercel |
| Automated tests | Node.js test runner and Vitest |

## Application areas

| Area | Route |
|---|---|
| Public business directory | `/` |
| French directory | `/fr` |
| Business registration and sign-in | `/login` |
| Business dashboard | `/dashboard` |
| Public business page | `/b/<slug>` |
| French public business page | `/fr/b/<slug>` |
| Customer booking management | `/booking/manage` |
| Customer account area | `/account` |
| Super-admin area | `/super` |
| Email verification | `/verify-email` |
| Password reset | `/reset-password` |
| Health check | `/api/health` |

The public business URL uses a readable business-name slug. Previous slugs are reserved and redirect to the current canonical URL.

## Getting started

### Requirements

- Node.js 24
- npm
- A Firebase project with Realtime Database enabled
- A Firebase service account for server-side access

### 1. Get the source

```bash
git clone https://github.com/roschebori14/Corsa-business-.git
cd Corsa-business-
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Copy the example file and fill in the values for the services you intend to use:

```bash
cp .env.example .env.local
```

Do not commit `.env.local` or real credentials to Git.

### 4. Configure Firebase

1. Create a Firebase project.
2. Enable Firebase Realtime Database.
3. Generate a service-account key for server-side access.
4. Set the Firebase environment variables listed below.
5. Publish the repository's `database.rules.json` rules to the Realtime Database.

The application accesses business data from the server using the Firebase Admin SDK. The database rules are intended to deny direct client access.

### 5. Run the development server

```bash
npm run dev
```

Open http://localhost:3000.

## Environment configuration

Use `.env.example` as the source of truth for variable names. Configure secrets in your local `.env.local` file for development and in the Vercel project's Environment Variables for deployment.

### Core application and Firebase

| Variable | Purpose |
|---|---|
| `APP_URL` | Canonical public application URL |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | Service-account client email |
| `FIREBASE_PRIVATE_KEY` | Service-account private key |
| `FIREBASE_DATABASE_URL` | Realtime Database URL |
| `JWT_SECRET` | Secret used to sign application sessions; use a strong random value of at least 32 characters |
| `SUPER_ADMIN_EMAIL` | Initial super-admin email |
| `SUPER_ADMIN_PASSWORD` | Initial super-admin password |

### Optional integrations

| Variable(s) | Purpose |
|---|---|
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET` | Business logos and image uploads |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | AI assistant responses |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email verification, password reset and booking reminders |
| `FAPSHI_API_USER`, `FAPSHI_API_KEY`, `FAPSHI_BASE_URL` | Platform subscription payment integration |
| `BUSINESS_PAYMENT_ENCRYPTION_KEY` | Encryption for business-owned Fapshi credentials |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Browser push notifications |
| `CRON_SECRET` | Protects scheduled jobs and the detailed health check |
| `ERROR_MONITORING_WEBHOOK` | Optional HTTPS endpoint for sanitized server-error events |
| `TRIAL_DAYS`, `PLAN_PRICE_XAF`, `PAYMENT_INSTRUCTIONS` | Subscription trial, price and payment instructions |
| `TZ_OFFSET_MIN` | Optional timezone offset configuration |

Never expose service-account keys, API secrets, private VAPID keys, encryption keys or JWT secrets in browser code or public repositories.

## External services

The following services require their own accounts and configuration. Features that depend on an unconfigured service will not be fully available.

### Firebase
Firebase Realtime Database stores application data. The server uses the Admin SDK and service-account credentials. Publish `database.rules.json` and keep database access server-side.

### Cloudinary
Create a **signed upload preset** and configure the Cloudinary variables. Restrict accepted formats to JPG, PNG and WebP and use the application's upload folder policy. The browser checks for files over 5 MB before upload; this client-side check is a usability measure, not a server-enforced file-size security limit.

### Google Gemini
Create an API key and configure `GEMINI_API_KEY`. Manual FAQ keywords and configured answers can work without Gemini; AI-generated responses require the server-side Gemini configuration.

### Resend
Verify a sending domain, then configure `RESEND_API_KEY` and `EMAIL_FROM`. Email verification and password-reset email delivery depend on this integration.

### Fapshi
Configure the platform Fapshi credentials for subscription checkout. Set the webhook URL in the Fapshi dashboard to:

```
<APP_URL>/api/fapshi/webhook
```

Use Sandbox credentials while testing. The application rechecks payment status with Fapshi rather than trusting the webhook payload alone.

Businesses may also connect their own Fapshi service credentials for customer booking payments. These credentials require `BUSINESS_PAYMENT_ENCRYPTION_KEY` and are encrypted at rest.

### Web Push
Generate a VAPID key pair and configure all three VAPID variables. Browser push delivery requires a supported browser, an active subscription and the configured keys.

## Database and security

The project includes several application-level safeguards:

- **Business data isolation:** business records are scoped by business ID, which is resolved from the authenticated server-side user record.
- **Booking collision protection:** booking creation uses Firebase transactions and slot locks to prevent overlapping appointments from being accepted concurrently.
- **Server-side validation:** availability and staff assignment are checked again when a booking is submitted.
- **Customer booking links:** management links use high-entropy tokens. Only a SHA-256 hash is stored, and links expire after 180 days.
- **Payment verification:** payment status is rechecked with the payment provider and successful applications are designed to be idempotent.
- **Credential protection:** business Fapshi credentials are encrypted at rest.
- **Rate limiting:** rate-limit records are maintained in Firebase transactions.
- **Security headers:** response headers are configured in `next.config.mjs`. Content Security Policy is currently report-only while third-party integrations are being verified.

Keep production secrets in Vercel Environment Variables. Do not put secrets in client-side variables prefixed with `NEXT_PUBLIC_`.

## Development commands

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm test` | Run Node.js tests and Vitest |
| `npm run build` | Create a production build |
| `npm start` | Start the production server after building |

## Testing and deployment

Run the checks before deploying:

```bash
npm ci
npm test
npm run build
```

The repository also contains a GitHub Actions workflow that runs dependency installation, an npm security audit, tests and a production build on supported pushes.

The production project is connected to Vercel and deploys from the `main` branch. To deploy:

1. Connect the GitHub repository to the Vercel project.
2. Add the required Environment Variables in Vercel.
3. Deploy the `main` branch.
4. Verify the deployment and test the configured integrations.

The scheduled reminder endpoint is configured in `vercel.json` and runs daily at 07:00 UTC. Configure `CRON_SECRET` in Vercel.

## Scheduled reminders

Vercel calls `/api/cron/reminders` once daily. The job is intended to email customers with appointments scheduled for the following day. Reminder delivery requires a working Resend configuration and the cron secret.

## Project structure

```text
.
├── app/                  # Next.js routes, pages and API handlers
│   ├── api/              # Server-side API endpoints
│   ├── dashboard/        # Business-owner dashboard
│   ├── b/                # Public business pages
│   ├── fr/               # French-language pages
│   ├── login/            # Registration and authentication
│   └── super/            # Super-admin area
├── components/           # Shared UI components
├── lib/                  # Authentication, data, booking and integration logic
├── public/               # Icons, manifest and service worker
├── tests/                # Automated tests
├── database.rules.json   # Firebase Realtime Database rules
├── .env.example          # Environment variable template
├── next.config.mjs       # Next.js configuration and security headers
├── package.json          # Scripts and dependencies
└── vercel.json           # Vercel scheduled jobs
```

## Operational notes

- The subscription defaults are controlled by `TRIAL_DAYS` and `PLAN_PRICE_XAF`; the example configuration uses a 7-day trial and 5,000 XAF per month.
- The super-admin can extend a business subscription after payment confirmation. Manual extension is a fallback, not a substitute for verifying a payment.
- Directory browsing uses keyset pagination for the unfiltered directory. Filtered directory search uses indexed terms and cursor pagination; very large directories may need further performance work.
- Booking value shown in the dashboard includes confirmed and completed appointments. It does not by itself prove that payment was received.
- Configure and test Firebase backups using a protected external storage destination.
- Test payment flows in Sandbox before enabling live transactions.

## Support and contributions

This repository is maintained as the CORSA Business project. For bugs or proposed changes, open an issue in the GitHub repository with a clear description, reproduction steps and relevant non-sensitive logs.

Do not include passwords, private keys, access tokens, customer personal data or payment credentials in issues or logs.

## Receipts, client e-mails and page analytics

- **Receipts:** after booking, clients can download a branded PDF receipt (`GET /api/public/:slug/booking/:id/receipt?token=…`). It is linked from the booking confirmation, the manage-booking page, the customer account page and every booking e-mail. The PDF is generated in `lib/receipt.js` with no extra dependencies.
- **E-mails (Resend):** branded HTML e-mails (`lib/email-templates.js`) go to clients on booking, confirmation, cancellation/rejection, completion and the day-before reminder, and to owners for new bookings and a Monday weekly traffic report. Requires `RESEND_API_KEY` and `EMAIL_FROM`. Owners can switch alerts, the weekly report and client e-mails off in *Profile & Hours*.
- **Page analytics:** the public page records views, unique visitors (per browser session), traffic source, device, booking starts and contact clicks. Owners see them under *Page Analytics* in the dashboard (7/30/90 days).
- The cron in `vercel.json` (`/api/cron/reminders`, daily) also sends the Monday weekly report.

### Guided owner tour and rollout

Active owners see the guide once per business on each browser. The compass in the dashboard opens it again at the current section. Use the step picker to move to a topic, **Show me** to focus the panel, and **Escape** or the close button to dismiss it. Editing a field ends the tour. The controls do not submit forms, acknowledge notifications or start payments. The guide does not auto-open on payment returns.

Before releasing these changes, verify email delivery in the production environment. New production registrations need a configured email provider. Customer accounts without a recorded verification date must use **Resend verification link** and verify their address before accessing booking history. Existing sessions require a new login. New or changed passwords must fit bcrypt’s 72-byte limit.

Health monitoring can read the basic status at `/api/health`. Detailed diagnostics now require the cron secret in the HTTP Authorization bearer header. Remove any older query-string secrets from monitoring configuration and rotate them. Keep detailed results private. Confirm the live database rules match `database.rules.json` and the production service account has only the permissions it needs.
