# Job Application Tracker Web Platform

A multi-user, role-based web platform for tracking job applications, live deadline countdowns, interview stages, career analytics, and administrative audit logs.

## Architecture (`NFR-10` & `NFR-15`)
- **`/backend`**: Express + TypeScript RESTful JSON API (`/api/v1/`) with Prisma ORM, Zod validation, bcrypt password hashing, JWT access/refresh tokens, and RBAC (`USER`, `ADMIN`, `SUPER_ADMIN`).
- **`/frontend`**: Next.js App Router + TypeScript + Tailwind CSS + TanStack Table + Recharts responsive client (`360px`–`1920px`).
- **`/docs`**: REST API specification ([docs/API.md](docs/API.md)).

## Getting Started

1. **Configure environment variables**:
   - Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`, `DIRECT_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.
2. **Run database migrations & seed**:
   ```bash
   npx --prefix backend prisma migrate deploy
   npm run seed
   ```
   Seeded Super Admin: `admin@jobtracker.com` / `SuperAdmin@2026`
3. **Start development servers**:
   ```bash
   npm run dev
   ```
   - Backend API: `http://localhost:4000/api/v1/health`
   - Frontend App: `http://localhost:3000`

## Verification
```bash
npm --prefix backend run build
npm --prefix backend test
./frontend/node_modules/.bin/tsc -p ./frontend/tsconfig.json --noEmit
```
