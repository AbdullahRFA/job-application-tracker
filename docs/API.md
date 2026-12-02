# Job Application Tracker REST API (v1)

Base URL: `/api/v1`

All protected endpoints accept either an `Authorization: Bearer <accessToken>` header or the `accessToken` HttpOnly cookie.

## Health
- `GET /health` — Verifies API and PostgreSQL database connectivity.

## Authentication & Privacy (`/auth`)
- `POST /auth/register` — Register a new `USER` account (`name`, `email`, `password`). Sends email verification token.
- `POST /auth/verify-email` / `GET /auth/verify-email?token=...` — Verify email address (`FR-AUTH-02`).
- `POST /auth/resend-verification` — Resend email verification link.
- `POST /auth/login` — Authenticate with email/password. Enforces account lockout (`FR-AUTH-07`), email verification, and issues JWT access/refresh tokens.
- `POST /auth/refresh` — Rotate access token using refresh token.
- `POST /auth/logout` — Clear auth cookies and log `LOGOUT`.
- `POST /auth/forgot-password` — Request password reset token (`FR-AUTH-04`).
- `POST /auth/reset-password` — Reset password using token.
- `GET /auth/me` — Get current user profile and `sessionIdleTimeoutMinutes`.
- `PATCH /auth/me` — Update `name`, `emailRemindersOptIn`, `aiOptIn`.
- `GET /auth/me/export` — Export personal data as JSON (`NFR-12`).
- `DELETE /auth/me` — Soft-delete account for 30-day retention purge (`NFR-12`).

## Applications (`/applications`)
Requires authenticated + verified user. All records are strictly scoped to `req.user.id` (`AC-01`).
- `GET /applications` — List applications with `search`, `status`, `tier`, `overdue`, `sortBy`, `sortOrder`, `page`, `limit`.
- `POST /applications` — Create application (`companyName`, `tier`, `jobRole`, `deadline`, `status`, `jobPostLink`, `hrContact`, `feedback`, `action`).
- `GET /applications/:id` — Get single application (`403` if owned by another user).
- `PATCH /applications/:id` — Update application (`updatedAt` tracks Last Modified).
- `DELETE /applications/:id` — Delete application.
- `GET /applications/export` — Export applications to CSV (`FR-APP-10`).
- `POST /applications/import` — Import applications from CSV (`{ csv }` or `{ rows }`) (`FR-APP-11`).

## Dashboard (`/dashboard`)
- `GET /dashboard/summary` — Returns summary counters, 7-day upcoming deadlines, 48-hour urgent reminders, overdue count, and chart aggregations (`byStatus`, `byMonth`).

## Admin & Super Admin (`/admin`)
Requires `ADMIN` or `SUPER_ADMIN` role (`403` for `USER`). Private `feedback` fields are excluded from all admin activity views.
- `GET /admin/overview` — Platform metrics, 14-day login trends, and feature usage.
- `GET /admin/users` — Paginated user list with `search`, `role`, `status`.
- `GET /admin/users/:id/activity` — User activity metadata log.
- `PATCH /admin/users/:id/status` — Suspend or reactivate user account (logged to `AuditLog`).
- `GET /admin/audit-logs` — Paginated system-wide `AuditLog`.
- `GET /admin/alerts` — Locked/at-risk users and recent failed login events.
- `GET /admin/logs/export?type=activity|audit` — Export logs to CSV.

### Super Admin Only (`403` for `ADMIN` per `AC-02`)
- `PATCH /admin/users/:id/role` — Assign or revoke user role (`USER`, `ADMIN`, `SUPER_ADMIN`).
- `GET /admin/roles` — List roles and permissions.
- `PATCH /admin/roles/:roleName/permissions` — Update permissions for a role.
- `GET /admin/settings` — Get security settings (`maxFailedLoginAttempts`, `lockoutDurationMinutes`, `sessionIdleTimeoutMinutes`, `requireEmailVerification`).
- `PATCH /admin/settings` — Update security settings (logged to `AuditLog`).

## Email Reminders (`/reminders`)
- `GET /reminders/dispatch` / `POST /reminders/dispatch` — Dispatch 48-hour deadline reminder emails to opted-in users (`FR-NOT-02`). Protected by `CRON_SECRET` or `ADMIN`/`SUPER_ADMIN` JWT; deduplicated per user every 24 hours.
- `POST /reminders/test-mine` — Authenticated user triggers a test deadline reminder email for their own upcoming deadlines.

## Application & Profile Sharing (`/shares`)
- `POST /shares` — Create a share link (`scope: ALL | SELECTED`, `permission: VIEW | EDIT`, `applicationIds`).
- `GET /shares` — List current user's share links.
- `PATCH /shares/:id` — Update share link permission, title, active status, or selected applications.
- `DELETE /shares/:id` — Revoke/delete a share link.
- `GET /shares/with-me` — List users who have shared their applications with the current user.
- `GET /shares/public/:token` — Publicly view shared profile & applications (auto-connects logged-in viewers).
- `POST|PATCH|DELETE /shares/public/:token/applications` — Create, edit, or delete shared applications when `permission === 'EDIT'`.
