const STAGES = Object.freeze(['detected','evidence_ready','root_cause_review','change_proposed','change_approved','dispatched','observed','recovered','closed']);
const acknowledged = (receipt) => Boolean(receipt && receipt.provider && receipt.receipt_id && receipt.status === 'acknowledged' && !Number.isNaN(new Date(receipt.acknowledged_at).valueOf()));

function validateTelemetry(input, lastSequence) {
  for (const field of ['lot_ref','tool_ref','source_ref','schema_version','sequence','recorded_at','checksum']) if (input[field] === undefined || input[field] === null || input[field] === '') throw new Error(`${field} is required`);
  const sequence = Number(input.sequence);
  const recordedAt = new Date(input.recorded_at);
  if (!Number.isInteger(sequence) || Number.isNaN(recordedAt.valueOf()) || (lastSequence != null && sequence <= Number(lastSequence))) throw new Error('invalid or replayed fab telemetry');
  return { ...input, sequence, recorded_at: recordedAt.toISOString(), gap: lastSequence == null ? 0 : sequence - Number(lastSequence) - 1 };
}

function validateRootCause(input) {
  if (!input.hypothesis || !input.toolchain_version || !Array.isArray(input.evidence_refs) || !input.evidence_refs.length) throw new Error('root-cause hypothesis, toolchain, and evidence are required');
  const confidence = Number(input.confidence);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) throw new Error('confidence must be 0..1');
  return { ...input, confidence, manual_review: true };
}

function validateTransition(from, to, context = {}) {
  const allowed = { detected:['evidence_ready'], evidence_ready:['root_cause_review'], root_cause_review:['evidence_ready','change_proposed','closed'], change_proposed:['root_cause_review','change_approved'], change_approved:['dispatched'], dispatched:['observed'], observed:['recovered','root_cause_review'], recovered:['closed'], closed:[] };
  if (!allowed[from]?.includes(to)) throw new Error('invalid fab investigation transition');
  if (['change_approved','dispatched','closed'].includes(to) && !['process_engineer','shift_manager','safety_manager','admin'].includes(context.role)) throw new Error('fab authority required');
  if (to === 'change_approved' && (!context.safetyLimitsVerified || !context.recipeVersion || context.actorId === context.createdBy)) throw new Error('independent safety and recipe approval required');
  if (to === 'dispatched' && !acknowledged(context.mesReceipt)) throw new Error('typed acknowledged MES dispatch receipt required');
  if (to === 'closed' && !context.realizedOutcome) throw new Error('realized outcome required');
  return true;
}

module.exports = { STAGES, validateTelemetry, validateRootCause, validateTransition };
