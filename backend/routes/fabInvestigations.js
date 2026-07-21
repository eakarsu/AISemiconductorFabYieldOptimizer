const express = require('express');
const pool = require('../config/database');
const { validateTelemetry, validateRootCause, validateTransition } = require('../domain/fabInvestigationPolicy');
const router = express.Router();
const tenantOf = (req) => String(req.user.tenant_id || req.user.fab_id || req.user.id);

router.post('/telemetry', async (req,res,next) => {
  try {
    const tenant=tenantOf(req); const body=req.body || {};
    const last=await pool.query('SELECT MAX(source_sequence) AS sequence FROM fab_telemetry WHERE tenant_id=$1 AND source=$2 AND asset_id=$3',[tenant,body.source_ref,body.tool_ref]);
    const row=validateTelemetry(body,last.rows[0].sequence);
    await pool.query(`INSERT INTO fab_telemetry(tenant_id,asset_id,source,source_sequence,observed_at,values,quality,provenance)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[tenant,row.tool_ref,row.source_ref,row.sequence,row.recorded_at,row.values || {},row.quality || 'unverified',{schema_version:row.schema_version,checksum:row.checksum,gap:row.gap}]);
    res.status(202).json({accepted:true,sequence:row.sequence,gap:row.gap});
  } catch(error) { if (error.code==='23505') return res.status(200).json({accepted:true,replayed:true}); next(error); }
});

router.post('/cases', async (req,res,next) => {
  try {
    const tenant=tenantOf(req); if(!req.body.idempotency_key || !req.body.fab_id || !req.body.lot_id) throw new Error('idempotency_key, fab_id, and lot_id are required');
    const result=await pool.query(`INSERT INTO fab_investigations(tenant_id,fab_id,lot_id,idempotency_key,evidence,created_by)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(tenant_id,idempotency_key) DO UPDATE SET idempotency_key=EXCLUDED.idempotency_key RETURNING *`,[tenant,req.body.fab_id,req.body.lot_id,req.body.idempotency_key,req.body.evidence || {},String(req.user.id)]);
    res.status(201).json(result.rows[0]);
  } catch(error) { next(error); }
});

router.post('/cases/:id/root-causes', async (req,res,next) => {
  try {
    const tenant=tenantOf(req); const root=validateRootCause(req.body);
    const owned=await pool.query('SELECT id FROM fab_investigations WHERE id=$1 AND tenant_id=$2',[req.params.id,tenant]); if(!owned.rows[0]) return res.status(404).json({error:'Investigation not found'});
    const result=await pool.query(`INSERT INTO fab_root_causes(tenant_id,investigation_id,hypothesis,evidence_refs,toolchain,confidence)
      VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,[tenant,req.params.id,root.hypothesis,root.evidence_refs,{version:root.toolchain_version},root.confidence]); res.status(201).json(result.rows[0]);
  } catch(error) { next(error); }
});

router.post('/cases/:id/transition', async (req,res,next) => {
  const client=await pool.connect(); try {
    const tenant=tenantOf(req); await client.query('BEGIN'); const found=await client.query('SELECT * FROM fab_investigations WHERE id=$1 AND tenant_id=$2 FOR UPDATE',[req.params.id,tenant]);
    const current=found.rows[0]; if(!current){await client.query('ROLLBACK');return res.status(404).json({error:'Investigation not found'});} if(Number(req.body.version)!==current.version){await client.query('ROLLBACK');return res.status(409).json({error:'Stale workflow version'});}
    validateTransition(current.stage,req.body.to_stage,{...req.body.context,role:req.user.role,actorId:String(req.user.id),createdBy:current.created_by});
    const result=await client.query('UPDATE fab_investigations SET stage=$1,version=version+1,proposed_change=COALESCE($2,proposed_change),updated_at=NOW() WHERE id=$3 RETURNING *',[req.body.to_stage,req.body.proposed_change || null,current.id]);
    const receipt=req.body.context?.mesReceipt;
    if(receipt?.provider&&receipt?.receipt_id) await client.query(`INSERT INTO fab_integration_deliveries(tenant_id,investigation_id,provider,operation,idempotency_key,status,receipt)
      VALUES($1,$2,$3,$4,$5,'acknowledged',$6) ON CONFLICT(tenant_id,provider,idempotency_key) DO NOTHING`,[tenant,current.id,receipt.provider,req.body.to_stage,receipt.receipt_id,receipt]);
    await client.query('INSERT INTO fab_workflow_audit(tenant_id,investigation_id,actor_id,action,from_stage,to_stage,payload) VALUES($1,$2,$3,$4,$5,$6,$7)',[tenant,current.id,String(req.user.id),'investigation.transitioned',current.stage,req.body.to_stage,req.body.context || {}]);
    await client.query('COMMIT');res.json(result.rows[0]);
  } catch(error){await client.query('ROLLBACK').catch(()=>{});next(error);} finally{client.release();}
});
module.exports=router;
