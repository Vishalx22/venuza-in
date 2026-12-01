# Venuza SaaS Build Roadmap

- [x] Analyze all 6 Venuza specifications (PRD, Blueprint, ERD, API Contract, System & Technical Architecture)
- [x] Enable Lovable Cloud, Email/Password auth, Google & Lovable sign-in, and generate Pune/PCMC venue photography
- [ ] Apply multi-tenant database schema with RLS, plans, amenities, and seed verified Superadmin, Tenant, and Customer accounts
- [ ] Configure Venuza editorial hospitality design system (`src/styles.css`, fonts, layout shell, session-aware navigation)
- [ ] Build domain modules & typed server functions (`src/lib/domain.ts`, `src/lib/venuza.server.ts`, `src/lib/venuza.functions.ts`)
- [ ] Build Customer Marketplace (`/`, `/venues`, `/venues/$slug`, `/_authenticated/account`)
- [ ] Build Venue Owner / Tenant Portal (`/_authenticated/owner/*` — overview, business, branches with plan enforcement, venues & packages, 7-stage enquiry inbox, availability, subscription)
- [ ] Build Superadmin Portal (`/_authenticated/admin/*` — overview, business verifications, venue moderation, subscription plans, tenant subscriptions, audit logs)
- [ ] Build Auth & Password Reset flows (`/auth`, `/reset-password`)
- [ ] Add automated unit tests covering plan entitlements, enquiry transitions, and validation rules; run Vitest
- [ ] Verify end-to-end flows in Playwright (Marketplace, Tenant login & branch/enquiry actions, Superadmin login & verification/moderation/audit)
- [ ] Generate & visually inspect DOCX User Manuals for Superadmin and Tenant (with all credentials) in `/mnt/documents/`
- [ ] Record architecture rules in `AGENTS.md` and commit all changes