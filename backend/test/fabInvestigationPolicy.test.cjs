const test=require('node:test');const assert=require('node:assert/strict');const p=require('../domain/fabInvestigationPolicy');
const event={lot_ref:'L1',tool_ref:'T1',source_ref:'S1',schema_version:'v1',sequence:7,recorded_at:'2026-07-19T00:00:00Z',checksum:'sha:x'};
test('normalizes monotonic fab telemetry',()=>assert.equal(p.validateTelemetry(event,4).gap,2));
test('rejects replayed fab telemetry',()=>assert.throws(()=>p.validateTelemetry(event,7),/replayed/));
test('requires evidence-backed root cause',()=>assert.throws(()=>p.validateRootCause({hypothesis:'x',confidence:.9}),/toolchain/));
test('retains manual review on root cause',()=>assert.equal(p.validateRootCause({hypothesis:'etch drift',toolchain_version:'v2',evidence_refs:['e1'],confidence:.8}).manual_review,true));
test('requires independent safety approval',()=>assert.throws(()=>p.validateTransition('change_proposed','change_approved',{role:'process_engineer',actorId:'u1',createdBy:'u1',safetyLimitsVerified:true,recipeVersion:'r2'}),/independent/));
test('requires MES and realized outcome evidence',()=>{assert.throws(()=>p.validateTransition('change_approved','dispatched',{role:'shift_manager'}),/MES/);assert.equal(p.validateTransition('change_approved','dispatched',{role:'shift_manager',mesReceipt:{provider:'mes',receipt_id:'r1',status:'acknowledged',acknowledged_at:'2026-07-19'}}),true);assert.throws(()=>p.validateTransition('recovered','closed',{role:'shift_manager'}),/outcome/);});
