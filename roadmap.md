# Venuza SaaS Build Roadmap

## 1. Architecture & Foundation
- [x] Analyze all 6 Venuza specifications (PRD, Blueprint, ERD, API Contract, System & Technical Architecture)
- [x] Enable Lovable Cloud, Email/Password auth, Google & Lovable sign-in, and generate Pune/PCMC venue photography
- [x] Apply multi-tenant schema, hardened membership/approval boundaries, atomic enquiry history, plan quotas, and pilot accounts
- [x] Configure shared design system and session-aware navigation
- [x] Separate marketplace, owner, and admin server functions, domain validation, and server-only helpers
- [x] Record architecture rules in `AGENTS.md`

## 2. Core Features & Portals
- [x] Build customer marketplace, venue details, favourites, and enquiry history
- [x] Build tenant dashboard/overview, business profile, branches, venue drafts/packages, enquiry inbox, availability, and subscription viewing
- [x] Build Superadmin overview, verification, moderation, plan editing, subscription overrides, and audit viewing
- [x] Separate Superadmin console sign-in at `/console` with fresh credentials
- [x] Build sign-in, registration, and password reset forms *(email delivery/recovery round trip not yet verified)*

## 3. MCP & AI Integration
- [x] Add protected MCP venue search and enquiry reading, consent return flow, and browser-local venue reading (manifest generated; anonymous rejection and mocked consent actions checked)
- [ ] External assistant connection: requires publishing and a real client authorization round trip

## 4. Testing, Verification & Documentation
- [x] Run 10 passing tests, including real-account tenant isolation checks
- [x] Verify customer enquiry creation/readback, owner status/note persistence, Starter branch denial, Superadmin verification/audit, and mobile width
- [x] Generate and inspect both private DOCX manuals (2 pages each) with five pilot account credentials

## 5. UI/UX Polish & Production Launch
- [ ] Refresh the entire visual experience across marketplace, sign-in, tenant, and Superadmin workspaces; verify on desktop and mobile
- [ ] Live payments and production launch: blocked on approved commercial pricing/terms, payment provider setup, and production security/operations acceptance *(note: synthetic historical payments are not receipts)*
- [ ] Wider production readiness: configure live payments, custom domain, real listings, and email delivery checks *(waiting on provider setup and final decisions)*
