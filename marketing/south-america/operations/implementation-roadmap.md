# Preparation roadmap and release gates

## Phase 0 — completed in this branch
- Documented markets, roles, modules and disabled execution controls.
- Audited relevant existing agent documentation without running workflows.
- Identified that the reusable LATAM property-management agent is ServiceApp-branded and currently performs scheduled CRM writes.
- Identified a separate São Paulo outreach agent with real scheduled email sends and CRM updates.
- Identified Social-Media-Bot as ServiceApp-branded with live/test modes and documented manual live-run instructions.
- Identified the weekly landing-page report as ServiceApp-branded and connected to ServiceApp New Relic / Resend settings.

## Phase 1 — remaining preparation (no external activity)
- Confirm Portal brand name, public domain and approved contact/CTA destination.
- Validate the current Portal UI and produce a feature-by-feature approved claims register.
- Commission country-level market/competitor evidence packs with dated citations.
- Have local reviewers validate terminology and legal/privacy requirements.
- Approve separate Portal CRM classification and reporting design.
- Review draft content, SEO briefs, pricing research and demo script.

## Phase 2 — separate technical implementation (requires new explicit approval)
- Build a Portal-specific research-only agent in an isolated folder/repository path; do not edit the existing ServiceApp agents in place.
- Keep manual dispatch only, default dry-run, no CRM write, no email sender, no social publishing and no scheduled trigger.
- Add offline fixtures and tests for country routing, language selection, deduplication and product-line isolation.
- Verify that no secrets are required and no external side effects are possible.
- Add Portal-only analytics/reporting only after product owner approval and verified destinations.

## Phase 3 — activation (not authorized)
Requires a new explicit user instruction for each activation class: external research API runs, CRM writes, lead export, outbound messages, social publication, paid spend, scheduled automation, analytics deployment or production product claims. Legal review and product readiness gates remain mandatory.

## Completion definition
Preparation is complete only when owners have reviewed the market evidence, claims register, localizations, pricing assumptions, CRM separation, content drafts and technical safety tests. A draft PR merge is a separate approval decision; merging does not itself authorize campaigns.
