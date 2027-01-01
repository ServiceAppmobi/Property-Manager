# Public country-aware pricing extension

This script is a progressive enhancement for the existing ServiceApp public pricing page. It preserves the current React application and Premium Blue design and does not change the existing Lightsail /api/* route.

## Integration

After the Portal API public pricing endpoint is deployed:

1. Upload website/country-pricing.js to the existing public website bucket console-eu.serviceapp.mobi as assets/country-pricing.js.
2. Preserve the current asset hashes in the live root index.html; add this tag immediately before the closing body tag:

   <script defer src="/assets/country-pricing.js"></script>

3. Invalidate only /index.html and /assets/country-pricing.js on the existing CloudFront distribution.

The script:
- detects the visitor's country using IP lookup when no saved preference exists;
- allows manual country selection and persists it in localStorage;
- reads the public catalog from https://portal-api.serviceapp.mobi/api/public/pricing/catalog?countryCode=XX;
- hides the old hard-coded BRL price fallbacks, then renders country-specific subscription prices and a local-currency calculator;
- displays SMS/WhatsApp overage prices and prepaid bundles only after the backend marks their cost model publishable; until then it displays a cost-validation notice;
- shows an unavailable/error message instead of displaying the wrong country's prices;
- never falls back to BRL or another market when a country has no active Stripe prices (the current Stripe subscription catalogue covers 36 countries).

## Architecture and safety

- Dynamics CRM remains the source of truth for Portal tenant country and membership.
- Stripe on the Hexagon DSD Ltd account remains the central source of sellable prices.
- The public website calls the dedicated Portal API directly. It does not call or modify the existing Lightsail mobile API.
- No CloudFront origin/behavior, DNS, Lightsail, mobile ECS, mobile database or production S3 object is changed by this source PR.
- Do not publish this script until the Portal API PR has been built and deployed.
