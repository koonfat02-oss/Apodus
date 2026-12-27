# V3 Architecture Notes

## Tenant model
Organization is the tenant boundary. Users join organizations through memberships. Each customer brand belongs to exactly one organization. Tenant-owned records carry organization_id and are protected by RLS.

## Trust boundaries
- Browser: public Supabase URL + anon key only; user JWT; no service-role or provider secrets.
- Vercel Functions: validates user JWT, checks organization membership, calls provider APIs, encrypts/decrypts social tokens.
- Supabase: RLS is mandatory. `social_account_secrets` has no client policies and is backend-only.

## AI-ready data flow
Platform ingestion → normalized posts → immutable metric snapshots → deterministic KPI calculations → AI analysis snapshot → ideas/storyboards/assets/calendar → human approval → published performance snapshots → feedback evaluation.

## Learning approach
Do not fine-tune a model every month by default. Store versioned brand guidelines, historical performance, approved/rejected recommendations, and measured outcomes. Retrieve relevant history for the next analysis and compare recommendations with actual results.

## Important implementation note
Before enabling real multi-user use, add automated RLS tests, rate limiting, request validation, audit logs, and a secure server-side token encryption implementation. Do not trust organization_id supplied by the browser without checking the authenticated user's membership.
