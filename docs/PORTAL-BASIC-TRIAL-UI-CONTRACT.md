# Basic trial warning UI contract

The legacy CRM-cookie Portal shell now contains the presentation and client contract for the Basic trial notice.

## Expected server response

`GET /api/billing/status?accountId={CRM account GUID}`

The same-origin server must authenticate the existing CRM session, resolve and authorize the selected CRM account, and return:

- `billingStatus`
- `accessMode` (`full` or `billing_only`)
- `trialStartedAt`
- `trialEndsAt`
- `remainingDays`
- `reminder` (`none`, `seven_days`, `one_day`, `expired`)
- `canStartTrialWithoutPaymentMethod`
- `mustOfferCardPayment`

The client never calculates expiry or grants access based on local clock/storage.

## Card payment action

`POST /api/billing/checkout` with the selected CRM account ID as a selector only. The server must re-authorize the account, resolve the correct tenant and active Stripe price from trusted CRM/catalog data, and return an HTTPS Stripe Checkout URL. No amount, Price ID, customer ID, or tenant ID is accepted from the browser.

## UI behavior

- Show a dismissible warning popup when the server says payment must be offered; it is re-evaluated on each visit.
- The popup displays the exact trial expiry and remaining days and offers card payment.
- When `accessMode=billing_only`, the popup cannot be dismissed, non-billing modules and their data are hidden, and the navigation is restricted to billing/pricing.
- Server-side API authorization must independently enforce the billing-only restriction. Hiding UI is not a security boundary.

## Integration status

The frontend build is successful, but the corresponding `/api/billing/status` and `/api/billing/checkout` routes are not yet implemented in the connected backend. Until the authenticated server contract is available, the UI intentionally ignores a missing status endpoint and leaves the existing Portal experience unchanged. This branch is not production-ready and has not been deployed.
