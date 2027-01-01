# Production website login entry — Portal Manager

Date: 2027-01-01

## Required user flow

The public marketing website preserves its original Premium Blue login popup, including its language selector and Login / Register presentation.

- Login in the marketing popup authenticates directly against the existing Cognito User Pool `eu-west-2_cXU1ZWXEZ`, using the existing public web app client `4qcdcdmov3svcebgldk8ig693v` and the enabled `USER_PASSWORD_AUTH` flow.
- After successful authentication, the script stores the Cognito tokens using the same Amplify v6 browser-storage key format used by the Portal frontend, then navigates to `/portal/`. The Portal reads the same-origin session and resolves communities, memberships and roles through the Portal API / Dynamics CRM flow.
- The Register presentation remains visible, but self-service account creation is disabled because Cognito is configured with `AllowAdminCreateUserOnly=true`. The user is told that access requires an administrator invitation.
- Demo is not an authenticated production flow and must not grant access to the legacy mock console.

The Cognito app client is configured with `ALLOW_USER_PASSWORD_AUTH` and `ALLOW_USER_SRP_AUTH`. The marketing popup uses the first flow because the public client explicitly permits it; it does not contain a client secret. The script supports the first-login `NEW_PASSWORD_REQUIRED` challenge and common SMS, email and TOTP code challenges. Unsupported challenge types show an error instead of granting access.

## Source and deployment

- Source script: `website/cognito-popup-auth.js`.
- Production root website bucket: `console-eu.serviceapp.mobi`.
- Production script object: `assets/cognito-popup-auth.js`.
- Root page: `index.html`.
- CloudFront distribution: `E2365677UZXRGS`.
- Load the script before the existing marketing module bundle:
  `<script defer src="/assets/cognito-popup-auth.js"></script>`
- The existing original marketing bundle and stylesheet are retained; only the popup form submission is intercepted. The script is capture-phase so the legacy local hash-based handler cannot authenticate or open the mock console.
- Invalidate `/index.html` and `/assets/cognito-popup-auth.js` after publication.

## Security and scope

- Cognito is the sole authentication authority; no local password hashes or marketing-side account records are used to authenticate.
- No self-service Cognito signup is attempted or enabled.
- Tokens are kept in same-origin browser local storage using the existing Amplify v6 token-store key convention; no tokens are placed in URLs or sent to a third-party service.
- Do not change the Cognito User Pool, app client, Portal API, Dynamics CRM, mobile WebService, iOS/Android, SQL Server, PostgreSQL or Stripe for this integration.
- Keep the original root HTML backed up before each production publication.
