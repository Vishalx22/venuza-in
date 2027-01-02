# Architecture Audit

## Existing application

- Frontend: React 19, TypeScript, Vite, TanStack Start, TanStack Router, TanStack Query, Tailwind CSS, Radix UI.
- Backend: TanStack server functions containing direct Supabase/Postgres access.
- Database/auth: Lovable-managed Supabase/Postgres and Supabase Auth.
- Existing database migrations are owned by Lovable and were not modified.

## Route inventory

Public routes:
- `/`
- `/auth`
- `/reset-password`
- `/venues`
- `/venues/$slug`
- OAuth consent and well-known discovery routes

Authenticated routes:
- `/account`
- `/owner`
- `/owner/business`
- `/owner/branches`
- `/owner/venues`
- `/owner/enquiries`
- `/owner/availability`
- `/owner/subscription`
- `/admin`
- `/admin/verifications`
- `/admin/moderation`
- `/admin/plans`
- `/admin/subscriptions`
- `/admin/audit`

## Server responsibilities

Marketplace, owner, and admin business logic currently lives in TanStack `createServerFn` modules:
- `src/lib/marketplace.functions.ts`
- `src/lib/owner.functions.ts`
- `src/lib/admin.functions.ts`

The backend FastAPI service now owns a public REST boundary; existing privileged TanStack paths remain protected and unchanged until each workflow is migrated and verified.
