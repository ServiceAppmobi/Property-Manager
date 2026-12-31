# Production website login entry — Portal Manager

Date: 2026-12-31

## Required user flow

The public website's **Log in to console / Zaloguj do konsoli** actions must open the Portal Manager sign-in directly at:

`https://www.serviceapp.mobi/portal/`

They must not open the legacy website login modal first. The Portal page owns authentication through the dedicated Portal Cognito User Pool; after authentication, Portal API resolves communities, memberships and roles from Dynamics CRM.

## Production hotfix applied

The root website is served from S3 bucket `console-eu.serviceapp.mobi` behind CloudFront distribution `E2365677UZXRGS`.

- Preserved the previous root `index.html` as `index.html.backup-before-portal-direct-login-20261231`.
- Kept the previous JS asset `assets/index-DN2fex-W.js` unchanged for rollback.
- Published `assets/index-portal-direct-login-20261231.js`.
- Updated the desktop navigation, mobile navigation, hero and footer login actions to navigate directly to `/portal/`.
- Updated the `?login=1` entry path to navigate directly to `/portal/`.
- Kept free-trial/registration and demo actions separate; they are not the Portal login action.
- Updated root `index.html` to reference the new asset.
- CloudFront invalidation `I3APGPX5OBZHN77ZBMOTK1A04J` completed.

## Future source rebuild requirement

The production website bundle is currently published as static S3 assets. The source archive `Serviceapp+Nowoczesna+Strona+Www.tar.gz` in this repository was not rebuilt as part of this hotfix. Before a future website rebuild or replacement of the root assets, apply the same routing rule in the website source: all controls labelled as login for the console should navigate to `/portal/`, while registration and demo entry points remain distinct. Otherwise a later source deployment could restore the old modal.

## Scope protection

This change affects only the public website's login entry point and root static assets. It does not modify the main website content/design, Portal UI, Portal API, mobile API, iOS/Android, SQL Server, PostgreSQL, Dynamics CRM configuration or Stripe.
