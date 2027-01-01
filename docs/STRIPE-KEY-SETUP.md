# Hexagon DSD Stripe key for Portal pricing

The Portal API deliberately refuses to read or publish Stripe prices unless the configured key belongs to the approved Hexagon DSD Ltd account:

- Stripe account: Hexagon DSD Ltd
- Expected account ID: `acct_1Kr8f3FIDTk8pH4C`
- Mode: live
- Required permissions: read Account, read Products, read Prices
- Accepted key formats: live secret key (`sk_live_`) or live restricted key (`rk_live_`)

## Provisioning

1. In the Stripe Dashboard, switch to the Hexagon DSD Ltd account and create a live restricted API key with only the read permissions above.
2. In AWS Secrets Manager, region `eu-west-2`, create a new secret named `portal-premium-blue/stripe-live`.
3. Store the key as the secret's plain-text value. Do not put it in GitHub, source files, task-definition JSON, email, or ChatGPT.
4. Update the Portal API ECS task definition with a secret mapping:
   - environment name: `PORTAL_STRIPE_SECRET_KEY`
   - valueFrom: the ARN of `portal-premium-blue/stripe-live`
5. Register a new task definition revision and deploy the existing Portal API ECS service.

The API calls Stripe's read-only Account endpoint first and checks the returned account ID. It then reads active Products and Prices. A key for another Stripe account, a test-mode key, or a key without the required read permissions is rejected. No Stripe Price objects are created, updated, or deleted by the pricing reader.

## Current fail-closed state

The previously available `AppSettings__StripeSecretKey` and `Stripe_Account` fields in the shared mobile configuration do not identify the expected Hexagon DSD account. The Portal task definition therefore no longer references either field. Until the dedicated secret is provisioned, the Portal API remains healthy but returns HTTP 503 for Stripe-backed pricing. The daily Twilio cost import continues independently and stores provider-currency cost snapshots; local-currency margin comparisons and public pricing remain unavailable.
