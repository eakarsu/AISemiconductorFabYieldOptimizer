const crypto = require('crypto');
const pool = require('../config/database');

function stableStringify(value) {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value);
  return JSON.stringify(value, Object.keys(value).sort());
}

async function getPreviousAuditHash() {
  const result = await pool.query('SELECT audit_hash FROM audit_trail WHERE audit_hash IS NOT NULL ORDER BY id DESC LIMIT 1');
  return result.rows[0]?.audit_hash || 'GENESIS';
}

async function insertAuditEvent({
  eventType,
  entityType,
  entityRef,
  actor,
  severity = 'info',
  summary,
  beforeState = null,
  afterState = null,
}) {
  const previousHash = await getPreviousAuditHash();
  const payload = [
    previousHash,
    eventType,
    entityType,
    entityRef,
    actor,
    severity,
    summary,
    stableStringify(beforeState),
    stableStringify(afterState),
  ].join('|');
  const auditHash = crypto.createHash('sha256').update(payload).digest('hex');

  return pool.query(
    `INSERT INTO audit_trail
       (event_type, entity_type, entity_ref, actor, severity, summary, before_state, after_state, previous_hash, audit_hash)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
    [
      eventType,
      entityType,
      String(entityRef || ''),
      actor,
      severity,
      summary,
      beforeState ? JSON.stringify(beforeState) : null,
      afterState ? JSON.stringify(afterState) : null,
      previousHash,
      auditHash,
    ]
  );
}

module.exports = { insertAuditEvent };
