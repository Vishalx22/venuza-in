# Venuza SaaS Build Roadmap

- [x] Analyze all 6 Venuza specifications (PRD, Blueprint, ERD, API Contract, System & Technical Architecture)
- [x] Enable Lovable Cloud, Email/Password auth, Google & Lovable sign-in, and generate Pune/PCMC venue photography
- [x] Apply multi-tenant schema, hardened membership/approval boundaries, atomic enquiry history, plan quotas, and pilot accounts
- [x] Configure shared design system and session-aware navigation
- [x] Separate marketplace, owner and admin server functions, domain validation and server-only helpers
- [x] Build customer marketplace, venue details, favourites and enquiry history
- [x] Build tenant overview, business profile, branches, venue drafts/packages, enquiry inbox, availability and subscription viewing
- [x] Build Superadmin overview, verification, moderation, plan editing, subscription overrides and audit viewing
- [x] Build sign-in, registration and reset forms (email delivery/recovery round trip not verified)
- [x] Run 10 passing tests including real-account tenant isolation checks
- [x] Verify customer enquiry creation/readback, owner status/note persistence, Starter branch denial, Superadmin verification/audit, mobile width
- [x] Generate and inspect both private DOCX manuals, two pages each, with five pilot account credentials
- [x] Record architecture rules in AGENTS.md
- [ ] Live payments and production launch: blocked on approved commercial pricing/terms, provider setup and production security/operations acceptance; synthetic historical payments are not receipts- [x] Separate Superadmin console sign-in at /console with fresh credentials
- [ ] Wider production readiness (live payments, custom domain, real listings, email delivery check): waits on user decisions/providers

- [x] Add protected MCP venue search and enquiry reading, consent return flow, browser-local venue reading; manifest generated, anonymous rejection and mocked consent actions checked.
- [ ] External assistant connection: requires publishing and a real client authorization round trip.

- [ ] Refresh the entire visual experience: marketplace, sign-in, tenant and Superadmin workspaces; check desktop and mobile.
