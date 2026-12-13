# JobTrack — Job Application Tracker

JobTrack is a full-stack job-search workspace for organizing applications, tracking deadlines and interview stages, discovering opportunities, and managing job-search materials. It combines a Next.js web application with a TypeScript REST API and a PostgreSQL database.

The project includes specialized trackers for Bangladesh job circulars and research opportunities, as well as a job-discovery and CV-matching workspace for external remote-job listings.

## Contents

- [Features](#features)
- [Job tracker categories](#job-tracker-categories)
- [Technology](#technology)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database and migrations](#database-and-migrations)
- [API overview](#api-overview)
- [Project structure](#project-structure)
- [Available commands](#available-commands)
- [Testing](#testing)
- [Security, privacy, and deployment notes](#security-privacy-and-deployment-notes)

## Features

### Application tracking

- Create, edit, search, filter, sort, and delete application records.
- Track company priority, job title, application deadline, status, job-post URL, contact details, salary range, scheduled stage dates, and personal notes.
- View a dashboard with application summaries, status trends, upcoming deadlines, urgent reminders, and charts.
- Import and export application data as CSV.
- Track non-technical applications in dedicated, sector-specific workflows with their own fields and application stages.

### Job discovery and application support

- Synchronize job listings from the configured Himalayas, Jobicy, Remote OK, and Remotive source adapters.
- Search and filter discovered listings and check their source and synchronization status.
- Upload and parse PDF, DOCX, and TXT CVs (up to 5 MB each), keep multiple CV versions, and select an active CV.
- Maintain a candidate profile with skills, experience, projects, preferences, location, and work authorization.
- Calculate explainable job-match scores using skills, job-description relevance, experience, and eligibility checks.
- Review missing-skill recommendations and save discovered jobs for later.
- Generate evidence-based cover-letter drafts from profile/CV information and export them as TXT or DOCX.
- Analyze Bangladesh job circular text, including Bangla digits and common Bangla/English date formats, then review and confirm extracted deadlines.

> Job matching, CV extraction, circular analysis, and cover-letter drafting are implemented in the application code. They do not require a third-party generative-AI API key.

### Accounts and collaboration

- Register, verify email, sign in with a password or Google, refresh sessions, reset passwords, and update a profile.
- Choose enabled tracker categories and maintain candidate-profile information.
- Share application or tracker records using links with view or edit permissions, for all records or selected records.
- Export personal data and request account deletion.
- Use role-based access for `USER`, `ADMIN`, and `SUPER_ADMIN` accounts, including administrative account management and audit logs.
- Opt in to deadline reminder emails and configure an individual reminder lead time.
- Install the frontend as a progressive web app where the browser supports installation.

## Job tracker categories

The application supports the following tracker areas. The technical tracker is the general-purpose application tracker; the other categories have dedicated pages and specialized record fields.

| Category | Typical opportunities |
| --- | --- |
| Technical | Software, IT, and other technical or corporate roles |
| Government (Bangladesh) | BCS, ministries, PSC, Teletalk, and government circulars |
| University (Bangladesh) | Public and private university roles |
| Bank (Bangladesh) | Central, state-owned, and private bank roles |
| NGO / INGO / UN | Development organizations, donor projects, and UN agencies |
| Corporate | FMCG, multinational companies, management trainee, and corporate roles |
| Defense & law enforcement | Armed forces, BGB, ISSB, and police roles |
| Healthcare & pharma | Hospitals, licensed health professions, diagnostics, and pharmaceutical roles |
| RMG & textile | Factories, buying houses, textile mills, and related departments |
| Autonomous & utility | Power, energy, water, telecom, and other autonomous organizations |
| Media, aviation & hospitality | Airlines, aviation, media, and hotel roles |
| Research | PhD, thesis, research-project, postdoctoral, and fellowship applications |

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 |
| UI and visualization | Lucide icons, Recharts, TanStack Table, Leaflet |
| API | Node.js, Express 5, TypeScript, Axios client |
| Data and migrations | PostgreSQL, Prisma ORM 6 |
| Authentication and validation | JWT, bcrypt, Zod, role-based access control |
| Email | Nodemailer over configurable SMTP |
| CV parsing | Mammoth for DOCX, pdf-parse for PDF, built-in text extraction |
| Tests | Node.js test runner through `tsx`, TypeScript checks, ESLint |

## Architecture

```mermaid
flowchart LR
  Browser["Browser"]
  UI["Next.js frontend<br/>pages, components, client state"]
  APIClient["Axios API client<br/>JWT and refresh handling"]
  Express["Express REST API<br/>/api/v1"]
  Prisma["Prisma ORM"]
  DB[("PostgreSQL")]
  Sources["External job feeds<br/>Himalayas · Jobicy · Remote OK · Remotive"]
  SMTP["SMTP provider"]
  Avatar["Supabase Storage<br/>profile avatars"]
  CVFiles["Backend local storage<br/>uploaded CV files"]

  Browser --> UI
  UI --> APIClient
  APIClient --> Express
  Express --> Prisma
  Prisma --> DB
  Express --> Sources
  Express --> SMTP
  Express --> Avatar
  Express --> CVFiles
```

The frontend sends requests to the versioned API. The API applies authentication, authorization, and validation before accessing PostgreSQL through Prisma. Job-source synchronization retrieves external listings and persists normalized records for search and matching.

## Getting started

### Prerequisites

- Node.js 20.9 or later and npm.
- A PostgreSQL database. The example environment file is configured for Supabase Postgres; another compatible PostgreSQL provider can be used.
- SMTP credentials if you want to send verification, password-reset, and deadline-reminder emails.
- A Supabase project and service-role key if you want profile-avatar uploads.

### Install dependencies

Run these commands from the repository root. The root package coordinates both development servers; the backend and frontend have their own dependencies and lockfiles.

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### Configure the backend

Create the backend environment file:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set at least:

- `DATABASE_URL` — PostgreSQL connection URL used by the application.
- `DIRECT_URL` — direct PostgreSQL connection URL used by Prisma migrations.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` — long, random secrets; replace the development defaults.

Add SMTP and Supabase Storage settings if you need email delivery or avatar uploads. To enable Google sign-in, set `GOOGLE_CLIENT_ID` in `backend/.env` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `frontend/.env.local` to the same Google OAuth 2.0 Web client ID. Add your frontend origin (for example, `http://localhost:3000`) as an authorized JavaScript origin in Google Cloud. See [Environment variables](#environment-variables) for details.

### Apply migrations and seed roles

```bash
cd backend
npx prisma migrate deploy
cd ..
npm run seed
```

The seed command creates the `USER`, `ADMIN`, and `SUPER_ADMIN` roles and their permissions, as well as an initial Super Admin account. **The seed source currently contains a fixed development password. Review and change it before running the seed in any shared or production environment, and rotate the account password immediately.**

### Start the application

From the repository root:

```bash
npm run dev
```

The frontend is available at [http://localhost:3000](http://localhost:3000). The API health check is at [http://localhost:4000/api/v1/health](http://localhost:4000/api/v1/health); it checks database connectivity as well as API availability.

The frontend defaults to `http://localhost:4000/api/v1` for API requests. Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if your API runs at a different address.

## Environment variables

Backend settings are loaded from `backend/.env`. Do not commit environment files or expose server-only credentials through `NEXT_PUBLIC_*` variables.

| Variable | Required | Purpose |
| --- | :---: | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection used by the API and Prisma. |
| `DIRECT_URL` | Yes | Direct PostgreSQL connection used for Prisma migrations. |
| `JWT_ACCESS_SECRET` | Yes in production | Signs access tokens. The development fallback must not be used in production. |
| `JWT_REFRESH_SECRET` | Yes in production | Signs refresh tokens. The development fallback must not be used in production. |
| `PORT` | No | API port; defaults to `4000`. |
| `FRONTEND_URL` | No | Allowed frontend origin for credentialed CORS and links in email; defaults to `http://localhost:3000`. |
| `GOOGLE_CLIENT_ID` | For Google sign-in | Google OAuth 2.0 Web client ID used by the API to verify Google ID tokens. |
| `NODE_ENV` | No | Runtime mode. Production requires explicit JWT secrets. |
| `JWT_ACCESS_EXPIRES_IN` | No | Access-token lifetime; defaults to `2h`. |
| `JWT_REFRESH_EXPIRES_IN` | No | Refresh-token lifetime; defaults to `30d`. |
| `MAX_FAILED_LOGIN_ATTEMPTS` | No | Failed attempts before login lockout; defaults to `5`. |
| `LOCKOUT_DURATION_MINUTES` | No | Login-lockout duration; defaults to `15`. |
| `SESSION_IDLE_TIMEOUT_MINUTES` | No | Configured idle-session timeout; defaults to `480`. |
| `BCRYPT_ROUNDS` | No | Password-hashing cost; defaults to `12`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | No | SMTP connection settings. Defaults are an empty host, port `587`, and `false`. |
| `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | SMTP credentials and sender address. Configure these for real email delivery. |
| `CRON_SECRET` | Recommended for scheduled dispatch | Secret accepted by the reminder-dispatch endpoint as an alternative to an admin JWT. |
| `REMINDER_WINDOW_HOURS` | No | Default reminder window; defaults to `48` hours. |
| `SUPABASE_URL` | No | Supabase project URL for profile-avatar storage. |
| `SUPABASE_SERVICE_ROLE_KEY` | For avatar uploads | Server-only Supabase service-role key. Never put this in frontend configuration. |
| `SUPABASE_STORAGE_BUCKET` | No | Avatar bucket name; defaults to `avatars`. |

Frontend:

| Variable | Required | Purpose |
| --- | :---: | --- |
| `NEXT_PUBLIC_API_URL` | No | API base URL, including `/api/v1`; defaults to `http://localhost:4000/api/v1`. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | For Google sign-in | Same Google OAuth 2.0 Web client ID as `GOOGLE_CLIENT_ID`; enables the Google sign-in button. |

## Database and migrations

The Prisma schema is in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma). SQL migrations are stored in [`backend/prisma/migrations/`](backend/prisma/migrations/) and should be applied in order with `prisma migrate deploy`.

The schema includes user accounts and permissions, core applications, tracker-specific application records, activity and audit logs, share links and connections, candidate profiles and CV metadata, discovered jobs, match results, saved jobs, cover letters, circular analyses, and site-visit records.

To create a new migration during development after changing the Prisma schema:

```bash
cd backend
npx prisma migrate dev --name describe_the_change
```

Review the generated migration before applying it to other environments.

## API overview

All API routes are under `/api/v1`. Most tracker and job-search endpoints require an authenticated account with a verified email. Protected endpoints accept an access token in the `Authorization: Bearer` header or the `accessToken` HttpOnly cookie.

| Route group | Purpose |
| --- | --- |
| `/health` | API and database health check. |
| `/auth` | Registration, email verification, login, token refresh, password reset, profile, avatar, data export, and account deletion. |
| `/applications` | Core application CRUD, filtering, CSV import, and CSV export. |
| `/dashboard` | Dashboard summary and application analytics. |
| `/admin` | User management, audit logs, platform metrics, and role/security settings. |
| `/reminders` | Deadline-reminder dispatch and a user-triggered test reminder. |
| `/shares` | Share-link management, shared-with-me records, and public share access. |
| `/govt-jobs`, `/university-jobs`, `/bank-jobs` | Bangladesh public-sector, university, and bank trackers. |
| `/ngo-jobs`, `/corporate-jobs`, `/defense-jobs` | NGO, corporate, and defense trackers. |
| `/healthcare-jobs`, `/rmg-jobs`, `/autonomous-jobs`, `/media-aviation-jobs` | Specialized sector trackers. |
| `/research-apps` | Research, thesis, PhD, and fellowship application tracking. |
| `/candidate-profile`, `/cvs` | Candidate preferences, profile information, and CV management. |
| `/discovered-jobs`, `/job-sources/status` | External listing synchronization and source status. |
| `/job-matches`, `/job-search/bundle`, `/job-search/analytics` | Match calculations, skill gaps, job-search bundle, and analytics. |
| `/saved-jobs`, `/cover-letters` | Saved listings and evidence-based cover-letter drafts/exports. |
| `/circular-analysis` | Analyze and review job-circular details and deadlines. |

The API reference in [`docs/API.md`](docs/API.md) documents the core authentication, application, dashboard, admin, reminder, and sharing endpoints. The route modules in [`backend/src/routes/`](backend/src/routes/) contain the full route definitions, including sector-specific and job-search endpoints.

## Project structure

```text
.
├── backend/
│   ├── api/                 # Serverless API entry point
│   ├── prisma/
│   │   ├── migrations/      # PostgreSQL schema migrations
│   │   ├── schema.prisma    # Data model
│   │   └── seed.ts          # Roles, permissions, initial admin
│   ├── src/
│   │   ├── config/          # Environment and database configuration
│   │   ├── controllers/     # HTTP request handlers
│   │   ├── integrations/    # External job-source adapters
│   │   ├── middlewares/     # Authentication and error handling
│   │   ├── routes/          # REST route definitions
│   │   ├── services/        # Business logic and integrations
│   │   └── validators/      # Request schemas
│   └── tests/               # Backend tests
├── docs/
│   └── API.md               # Core REST API reference
├── frontend/
│   ├── public/              # Icons, manifest, and service worker
│   └── src/
│       ├── app/             # Next.js App Router pages
│       ├── components/      # UI and tracker components
│       ├── context/         # Authentication context
│       ├── lib/             # API client, cache, tracker configuration
│       └── types/           # Frontend domain types
├── package.json             # Root development and seed commands
└── README.md
```

## Available commands

Run root commands from the repository root and package-specific commands with the corresponding `--prefix`.

| Command | Description |
| --- | --- |
| `npm run dev` | Start backend and frontend together. |
| `npm run dev:backend` | Start the backend with `tsx watch`. |
| `npm run dev:frontend` | Start the Next.js development server. |
| `npm run seed` | Seed backend roles, permissions, and the initial Super Admin account. |
| `npm --prefix backend run build` | Generate Prisma Client and compile the backend TypeScript. |
| `npm --prefix backend start` | Start the compiled backend from `backend/dist`. |
| `npm --prefix backend test` | Run backend tests with Node's test runner through `tsx`. |
| `npm --prefix frontend run lint` | Run ESLint on the frontend. |
| `npm --prefix frontend run build` | Create the frontend production build. |
| `npm --prefix frontend start` | Serve the built frontend. |

## Testing

Backend tests are in `backend/tests/` and cover authentication, application flows, sharing, reminders, admin operations, sector trackers, and job-search/intelligence behavior.

```bash
npm --prefix backend test
npm --prefix backend run build
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Security, privacy, and deployment notes

- Passwords are hashed with bcrypt. Authentication includes JWT access and refresh tokens, email verification, login rate limiting, and configurable account lockout.
- The API uses Helmet, credentialed CORS restricted to `FRONTEND_URL`, and role/ownership checks for protected resources. Keep frontend and backend origins configured correctly.
- Use unique production JWT secrets. Keep database passwords, SMTP credentials, and the Supabase service-role key in the deployment platform's secret manager.
- The Supabase avatar bucket is configured as public by the current storage service. Do not store sensitive files in that bucket.
- **CV files are stored on the backend host's local disk** under `backend/private_uploads/cvs`; only their metadata and parsed text are stored in PostgreSQL. The current CV storage implementation is not remote object storage. Deployments with ephemeral filesystems must add persistent private storage before relying on uploaded CVs, and should plan appropriate backups and access controls.
- The project includes a Vercel cron configuration for the reminder-dispatch endpoint. Configure `CRON_SECRET` or an authorized admin identity and SMTP settings before relying on scheduled delivery. Confirm the scheduler's timezone and deployment behavior.
- Database migrations should be deployed before starting a release that depends on a schema change.
- The seed script contains a fixed development Super Admin password. Do not run it unchanged in shared or production environments.
- Configure and verify the external job sources, SMTP provider, database backups, and persistent file storage independently for each deployment. No public live-demo URL is defined in this repository.

## Contributing

Contributions, bug reports, and documentation improvements are welcome.

1. Open an issue to describe a significant change or bug before starting work.
2. Create a focused branch for your change.
3. Keep API, frontend, and database changes consistent. For schema updates, add and review a Prisma migration rather than editing an applied migration.
4. Add or update tests for behavior you change. Run the relevant checks before submitting:

   ```bash
   npm --prefix backend test
   npm --prefix backend run build
   npm --prefix frontend run lint
   npm --prefix frontend run build
   ```

5. Update the documentation when behavior, configuration, or API usage changes.
6. Never commit `.env` files, credentials, personal data, or uploaded CVs.
7. Open a pull request with a clear summary, testing performed, and screenshots for user-facing changes when helpful.

## Contributors

Thank you to everyone who contributes to JobTrack. See the [contributors page](https://github.com/AbdullahRFA/job-application-tracker/graphs/contributors) for the contributors recorded on GitHub.

## Author

**Abdullah Nazmus-Sakib**

Software Engineer · Full-Stack Developer · AI/ML and SQA Enthusiast

- B.Sc. in Computer Science and Engineering, Jahangirnagar University, Bangladesh
- Currently pursuing an M.Sc. in Computer Science and Engineering

[Portfolio](https://portfolio-web-site-tau-three.vercel.app/) · [GitHub](https://github.com/AbdullahRFA) · [LinkedIn](https://www.linkedin.com/in/abdullahrfa/)
