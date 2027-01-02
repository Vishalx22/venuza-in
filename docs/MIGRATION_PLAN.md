# Migration Plan

1. Preserve Lovable-managed Supabase migrations and existing RLS policies.
2. Keep the existing TanStack UI in `frontend/` during migration.
3. Replace public marketplace server calls with FastAPI REST calls in controlled phases.
4. Add authenticated account, owner, and admin FastAPI routes by workflow.
5. Migrate privileged operations one at a time and verify role checks and tenant boundaries.
6. Remove TanStack server-function data access only after the corresponding FastAPI route has tests.
7. Run frontend build/tests and FastAPI health/integration tests before finalizing.

## Phase A status

Completed:
- Audited the existing React, TypeScript, TanStack, Supabase, and PostgreSQL architecture.
- Moved the frontend to `frontend/`.
- Added the FastAPI service under `backend/`.
- Migrated public venue listing, venue detail, and public catalog server calls to FastAPI REST endpoints.
- Preserved existing Lovable-managed database migrations and RLS boundaries.
- Verified FastAPI health, Python compilation, frontend tests, and frontend production build.

Remaining:
- Migrate authenticated account, owner, and admin workflows to FastAPI routes.
- Add owner and admin route authorization tests using a non-production Supabase project.
- Add database integration tests with SQLAlchemy only if a server-side PostgreSQL connection is provided.
