-- ============================================================
-- 0053_dormant_statuses.sql — "Not responding" for leads, "Dormant" per
-- application stage
-- ------------------------------------------------------------
-- Leads (lead_stage): not_responding — the applicant has gone quiet.
-- Applications (application_status_v2): one Dormant per stage, like the
-- existing per-stage Deferred/Refunded, so staff can see *where* an
-- application went quiet. Labels and stage mapping live in
-- lib/leads/display.ts.
--
-- Additive only: no existing row changes. ADD VALUE ... IF NOT EXISTS makes
-- a re-run harmless. Run this BEFORE deploying the code that offers these
-- statuses, or saving one fails with "invalid input value for enum".
-- ============================================================

alter type lead_stage add value if not exists 'not_responding' before 'rejected';

alter type application_status_v2 add value if not exists 'app_dormant' after 'app_deferred';
alter type application_status_v2 add value if not exists 'deposit_dormant' after 'deposit_refunded';
alter type application_status_v2 add value if not exists 'visa_dormant' after 'visa_refunded';
alter type application_status_v2 add value if not exists 'enrollment_dormant' after 'enrolled';

notify pgrst, 'reload schema';
