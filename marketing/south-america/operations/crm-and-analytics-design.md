# CRM separation and analytics design — specification only

## Data separation
Use an explicit product discriminator for every future record and event:
- `product_line = portal_zarzadcy`
- `brand = Portal Zarządcy`
- `campaign_namespace = portal-sa`

Keep Portal data, ServiceApp mobile leads and Presupuesto document-pack leads logically separated in views, reports, attribution and access. Never reuse ServiceApp campaign subjects, links, app identifiers, payment products or contact sequences.

## Suggested future CRM fields (design proposal, not schema instructions)
Organization, country, city/region, preferred language, segment, public website, source URL, source type, discovery date, research query, evidence note, confidence, human verification state, privacy/contact-basis review, owner, next manual action, product line, campaign/source attribution, suppression status and retention-review date.

Do not create Dataverse columns, records, views or automations as part of this preparation.

## Funnel definitions
- Researched: public organization candidate found.
- Verified: human confirmed the organization and relevant business activity.
- Qualified: human confirmed likely fit and a legitimate basis for a future conversation.
- Demo interest: organization explicitly requested / accepted a demo conversation.
- Evaluation: human-led product evaluation.
- Pilot-ready: product capability and operational readiness independently verified.
- Won / lost / nurture: only after a real commercial process exists.

Do not count raw search results as leads, impressions as demand, email acceptance as delivery, or demo requests as paying customers.

## KPI dictionary
Research: organizations found, source coverage, duplicate rate, verification rate, country/segment coverage.
Content: indexed pages, qualified organic visits, engagement by country/language, content-assisted demo requests.
Funnel: verified-to-qualified rate, qualified-to-demo rate, demo-to-evaluation rate, evaluation-to-pilot rate, sales-cycle duration.
Economics: cost per verified organization, cost per qualified opportunity, acquisition cost, contribution margin (only after real cost/revenue data exists).

## Analytics events (future implementation)
`portal_page_view`, `portal_country_select`, `portal_language_select`, `portal_demo_info_view`, `portal_research_interest_submit`, `portal_demo_request`.
Define consent, data minimization, retention, event ownership and test environment before implementation. Do not install trackers or send events now.
