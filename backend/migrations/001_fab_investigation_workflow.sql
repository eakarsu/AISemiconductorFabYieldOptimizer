BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS fab_telemetry (
  id BIGSERIAL PRIMARY KEY, tenant_id TEXT NOT NULL, asset_id TEXT NOT NULL, source TEXT NOT NULL, source_sequence BIGINT NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL, values JSONB NOT NULL, quality TEXT NOT NULL, provenance JSONB NOT NULL, UNIQUE(tenant_id, source, asset_id, source_sequence)
);
CREATE TABLE IF NOT EXISTS fab_investigations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL, fab_id TEXT NOT NULL, lot_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL, stage TEXT NOT NULL DEFAULT 'detected', version INTEGER NOT NULL DEFAULT 1, evidence JSONB NOT NULL,
  proposed_change JSONB, created_by TEXT NOT NULL, assigned_to TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tenant_id,idempotency_key), CHECK(stage IN ('detected','evidence_ready','root_cause_review','change_proposed','change_approved','dispatched','observed','recovered','closed'))
);
CREATE INDEX IF NOT EXISTS fab_investigations_tenant_stage_idx ON fab_investigations(tenant_id,stage,updated_at DESC);
CREATE TABLE IF NOT EXISTS fab_root_causes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL, investigation_id UUID NOT NULL REFERENCES fab_investigations(id),
  hypothesis TEXT NOT NULL, evidence_refs JSONB NOT NULL, toolchain JSONB NOT NULL, confidence NUMERIC NOT NULL, disposition TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), CHECK(confidence BETWEEN 0 AND 1)
);
CREATE TABLE IF NOT EXISTS fab_integration_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL, investigation_id UUID REFERENCES fab_investigations(id),
  provider TEXT NOT NULL, operation TEXT NOT NULL, idempotency_key TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', attempt_count INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ, request JSONB NOT NULL DEFAULT '{}', receipt JSONB, last_error TEXT, UNIQUE(tenant_id,provider,idempotency_key),
  CHECK(status IN ('pending','sent','acknowledged','failed','dead_letter','reconciled'))
);
CREATE TABLE IF NOT EXISTS fab_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL, corpus_version TEXT NOT NULL, toolchain_version TEXT NOT NULL,
  yield_lift NUMERIC, false_intervention_rate NUMERIC, constraint_violations INTEGER NOT NULL DEFAULT 0, replay_window JSONB NOT NULL,
  passed BOOLEAN NOT NULL, details JSONB NOT NULL DEFAULT '{}', evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS fab_workflow_audit (
  id BIGSERIAL PRIMARY KEY, tenant_id TEXT NOT NULL, investigation_id UUID, actor_id TEXT NOT NULL, action TEXT NOT NULL,
  from_stage TEXT, to_stage TEXT, payload JSONB NOT NULL DEFAULT '{}', occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE OR REPLACE FUNCTION fab_workflow_audit_immutable() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'fab workflow audit is append-only'; END; $$;
DROP TRIGGER IF EXISTS fab_workflow_audit_no_mutation ON fab_workflow_audit;
CREATE TRIGGER fab_workflow_audit_no_mutation BEFORE UPDATE OR DELETE ON fab_workflow_audit FOR EACH ROW EXECUTE FUNCTION fab_workflow_audit_immutable();
COMMIT;
