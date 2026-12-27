# Company lead research specification — no CRM writes

## Purpose
Define a compliant, human-reviewed research process for identifying property-management organizations. This is a specification only; it does not run searches, contact prospects or create CRM records.

## Reusable asset audit
The existing `Working-AI-Agents/property-management-latam` agent covers Brazil, Chile, Colombia, Peru, Argentina and Uruguay. Its README documents a daily 10:00 São Paulo schedule, up to 20 new Dataverse Lead records/day, deduplication by email and an owner report. It currently labels leads and links reports as ServiceApp and points to `https://serviceapp.mobi/`. It is not a Portal agent and must not be repurposed in place.

The existing `serviceapp-sao-paulo-outreach` workflow performs real outbound email, CRM updates and scheduled jobs. It is ServiceApp-specific and must remain untouched and must never be used for Portal outreach.

## Portal research-only design
- Create a separate Portal prospect dataset / CRM view only after the owner authorizes a data design and privacy review.
- Research organizations, not private individuals. Prefer official company websites, public business directories and public association member directories.
- Store organization name, country, city/region, public website, public role-based contact channel (if clearly published), source URL, discovery date, research query, segment, evidence note and confidence.
- Do not infer or scrape personal email addresses, private phone numbers, private social profiles or non-public information.
- Do not use private WhatsApp groups, login-only content, purchased lists of unknown provenance or prohibited automated scraping.
- Deduplicate by normalized organization domain + country; email is secondary evidence, not the only identity key.
- Mark every record as an unverified research candidate until a human checks the organization, role, source, contact basis and local legal requirements.
- No email, call, WhatsApp, SMS, social DM, CRM write, export or follow-up.

## Human review states
`candidate → source_checked → organization_verified → contact_basis_reviewed → approved_for_future_use / rejected`

No automated transition may move a record into an outreach-ready state.

## Future country-specific review
Before any prospecting or contact, obtain local review of privacy law, legitimate-interest/consent requirements, electronic marketing rules, opt-out requirements, data retention and cross-border transfer obligations. This document is not legal advice.
