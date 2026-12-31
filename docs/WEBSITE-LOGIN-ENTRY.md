# Production website login entry — Portal Manager

Date: 2026-12-31

## Required user flow

Every public-website action that opens the legacy **login** modal must instead open the Portal Manager sign-in directly at:

`https://www.serviceapp.mobi/portal/`

There must be exactly one login screen: the Portal's Cognito sign-in form. The public website must not first ask for a separate/legacy website username and password and then redirect to a second login form. After Portal authentication, Portal API resolves communities, memberships and roles from Dynamics CRM.

## Production hotfixes applied

The root website is served from S3 bucket `console-eu.serviceapp.mobi` behind CloudFront distribution `E2365677UZXRGS`.

### Initial direct-entry hotfix

- Preserved the original root HTML as `index.html.backup-before-portal-direct-login-20261231`.
- Published `assets/index-portal-direct-login-20261231.js`.
- Changed desktop navigation, mobile navigation, hero and footer login actions to navigate directly to `/portal/`.
- Changed the `?login=1` entry path to navigate directly to `/portal/`.
- CloudFront invalidation `I3APGPX5OBZHN77ZBMOTK1A04J` completed.

### Single-login-screen correction

The first hotfix did not remove the legacy login-modal state itself. That allowed some website entry points to still open the legacy login form, whose successful submit then redirected to the Portal and showed a second form.

- Preserved the immediately previous root HTML as `index.html.backup-before-single-window-login-20261231`.
- Published `assets/index-portal-direct-login-single-window-20261231.js`.
- Replaced the legacy login-modal state effect so that opening the website's `login` modal state immediately navigates to `/portal/`, before the legacy form can be displayed or credentials can be entered there.
- The Portal's Cognito login is now the only login form in this flow; legacy website credential validation is bypassed.
- Updated root `index.html` to reference the corrected asset.
- CloudFront invalidation `I12PQWLT4FDPTJPE2CSVYO3T52` completed.
- Post-deployment verification confirmed that root `index.html` references the corrected asset, the corrected login redirect is present exactly once, and the previous login-modal effect is absent.

## Future source rebuild requirement

The production website bundle is published as static S3 assets. The source archive `Serviceapp+Nowoczesna+Strona+Www.tar.gz` in this repository was not rebuilt as part of these hotfixes. Before a future website rebuild or replacement of the root assets, apply the same rule in the website source: all console-login controls and any code path that opens the legacy `login` modal must navigate directly to `/portal/`. Registration and free-trial flows remain distinct.

## Scope protection

These changes affect only the public website's login entry point and root static assets. They do not modify the main website content/design, Portal UI, Portal API, mobile API, iOS/Android, SQL Server, PostgreSQL, Dynamics CRM configuration or Stripe.
