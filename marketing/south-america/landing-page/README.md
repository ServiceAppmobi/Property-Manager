# Portal Zarządcy — landing page package

Status: **DESIGNED / NOT PUBLISHED**.

This is a static, responsive landing page modeled on the section-based approach used by the ServiceApp Marketplace landing generator, but kept completely separate from ServiceApp brand assets, URLs, product claims, pricing, analytics, publishing workflows and mobile-store CTAs.

## Files
- `index.html`: Brazilian Portuguese (pt-BR) primary landing page.
- `es/index.html`: Spanish-language version for country-level adaptation.
- `en/index.html`: English version.
- `nl/index.html`: Dutch version.
- `fr/index.html`: French version.
- `styles.css`: shared responsive Premium Blue design system.

## Expanded country and city localization
- `markets/index.html`: directory for 22 sovereign countries across North, Central and South America, plus French Guiana.
- `markets/<country-code>/index.html`: country-level localized landing pages with country-specific language tags.
- `markets/<country-code>/<city-slug>/index.html`: initial priority-city pages, linked from the market directory.
- `LOCAL-SEO-ARCHITECTURE.md`: locale inventory, city-page quality gates and technical SEO release checklist.
- 54 initial city pages across the 23 market entries form a priority shortlist, not every municipality. Additional cities require keyword-demand and unique-content validation; do not mass-publish duplicate pages.

## Page structure
1. Header and language selector.
2. Hero section with product positioning and CTA to explore the concept.
3. Value proposition cards.
4. Product/module overview.
5. Three-step evaluation journey.
6. Product-status transparency notice.
7. FAQ.
8. Closing CTA and legal/product disclaimer.

## Product-claim guardrails
Portal Zarządcy is currently a front-end prototype. The page explicitly says so. Module names describe screens/concepts represented in the UI prototype and do not claim a production backend, database, integrations, payments, automations, resident communications or operational service.

## CTA and publishing status
The calls to action are internal page anchors only. No lead form, email sender, CRM integration, analytics tracker, external link, phone/WhatsApp number, price or checkout is included. The official public domain, contact destination and approved conversion action must be confirmed before canonical URLs, hreflang, contact forms or live CTA destinations are added.

## Validation
Country/city pages are static HTML drafts. The 23 market entries cover 22 sovereign countries plus French Guiana; city coverage is a first priority set and not exhaustive. Canonical URLs, reciprocal hreflang, sitemap and final structured data remain blocked until the official domain and URL policy are approved.
Static HTML/CSS only; no build dependency. Open `index.html` locally or host the folder in an isolated preview environment after separate approval. This preparation does not publish or deploy the page.
