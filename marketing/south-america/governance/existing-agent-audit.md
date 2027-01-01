# Existing GitHub marketing assets — read-only audit

Audit date: 2026-12-27. This is a documentation review, not a runtime test. No workflow was dispatched and no secrets, schedules, CRM records or integrations were changed.

| Existing asset | Documented behavior | Portal reuse decision |
|---|---|---|
| `Working-AI-Agents/property-management-latam` | Daily scheduled discovery; up to 20 prospects/day; Dataverse Lead writes; owner report; no automatic prospect email. Six markets: BR, CL, CO, PE, AR, UY. README and report link are ServiceApp-branded. | Reuse as design reference only. Build an isolated Portal variant later; do not change this active ServiceApp agent. |
| `Working-AI-Agents/serviceapp-sao-paulo-outreach` | Scheduled discovery, Dataverse writes and real Resend outbound email with warm-up/send cap and suppression handling. | Do not reuse operationally. Never modify or dispatch for Portal. |
| `Social-Media-Bot` | ServiceApp Brazil/Mexico social listening; Actions every 4 hours; supports live, mock and test-email/test-push modes; instructions include live dispatch. | Reuse research taxonomy and human-review concept only. No live mode, posting, comments, DMs or notifications. |
| `Working-AI-Agents/.github/workflows/landing-pages-weekly-report.yml` | Weekly scheduled New Relic report using ServiceApp account ID and Resend secrets. | Do not alter. A separate Portal report would need distinct approved account/dashboard/recipient and manual-only start initially. |

## Important limitations
- README documentation is not proof that a workflow is currently enabled, healthy or recently successful. This audit did not inspect every workflow YAML, script, run history, secret scope or CRM permission.
- The LATAM agent currently writes to Dataverse, so it is not read-only even though it does not email prospects.
- The São Paulo agent sends real email. Its controls are not a safe default for a different product.
- Social-Media-Bot includes a live mode and a manual dispatch path. Do not run it.
- The weekly report contains ServiceApp-specific New Relic account/dashboard references and must remain isolated.

## Non-interference guarantee
No changes were made to `Working-AI-Agents`, `Social-Media-Bot`, ServiceApp workflows, CRM, Resend, New Relic, Stripe, DNS or production systems during this preparation.
