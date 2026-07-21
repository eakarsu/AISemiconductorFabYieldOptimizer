# Completeness review mapping

| Review requirement | Implementation |
|---|---|
| 1 | `fabInvestigations` persists monotonic telemetry and a versioned detection-to-outcome investigation with assignment, approvals and recovery. |
| 2 | Typed telemetry provenance and `fab_integration_deliveries` model MES/equipment operations with idempotency, retry scheduling, receipts, reconciliation and dead letters. |
| 3 | `fab_evaluations` captures versioned replay windows, yield lift, false interventions and constraint violations; policy tests cover replay and unsafe actions. |
| 4 | JWT-derived fab tenancy, process/safety role gates, independent change approval, append-only audit and manual recovery prevent autonomous recipe changes. |
| 5 | The generated root-cause and other AI/gap routes are quarantined; evidence-backed, confidence-scored hypotheses enter the canonical review workflow. |
| 6 | Pure policy tests, CI checks, additive migration, read-only startup verification and explicit migration/start commands provide nondestructive delivery. |
