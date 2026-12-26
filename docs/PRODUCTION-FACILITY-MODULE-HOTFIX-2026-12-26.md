# Production facility modules hotfix — 2026-12-26

## Scope
Frontend-only correction for `https://serviceapp.mobi/portal/`. No WebService, API, database, iOS, Android, or Stripe changes.

## Root cause
The earlier DOM-injection extension searched for a fixed `#root main` structure and English Pool/Gym labels. The deployed application is a React bundle with its own navigation model (`Qo`) and route renderer. Its Pool/Gym entries are native application routes, so the injected overlay did not integrate with the actual application navigation.

## Production correction
- Updated `portal-amplify/assets/index-BJs1UkHr.js` in S3 to add eight facility entries to the native central-management navigation: Community Hall, Courts & Fields, Spa & Sauna, Grill & Garden, Coworking, Work Room, Guest Parking, and EV Charger.
- Added native route branches that reuse the existing facility calendar/view component (`aw`) with each facility as its zone.
- Removed the previous `amenity-ui-extension.js` script include from `portal-amplify/index.html` to avoid the unsupported DOM overlay.
- Backed up the pre-change JavaScript bundle at `backups/portal-amplify/index-BJs1UkHr.js.before-facility-fix-20261226`.
- CloudFront distribution `E2365677UZXRGS` invalidation `I6Z9MB4T3L82KJJN9ZI62LFUKI` completed.

## Verification
- Read back the live S3 bundle and confirmed all eight facility labels are present (three occurrences each: navigation, route handling, and related compiled references).
- Read back `index.html` and confirmed the unsupported extension script include is absent.
- CloudFront invalidation status: `Completed`.
- Browser-level visual and interaction testing remains outstanding; no claim is made that every calendar interaction has been verified in a live browser.

## Important limitation
This is a UI-only prototype integration. Facility views reuse the existing facility calendar component and do not introduce backend/API/database functionality or persist real reservations.