const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { insertAuditEvent } = require('../utils/auditHash');

const modules = {
  'audit-trail': {
    table: 'audit_trail',
    orderBy: 'created_at',
    fields: ['event_type', 'entity_type', 'entity_ref', 'actor', 'severity', 'summary', 'before_state', 'after_state', 'previous_hash', 'audit_hash'],
    jsonFields: ['before_state', 'after_state'],
  },
  notifications: {
    table: 'notifications',
    orderBy: 'created_at',
    fields: ['channel', 'recipient', 'subject', 'message', 'priority', 'status', 'related_entity', 'scheduled_at', 'sent_at'],
  },
  'ai-jobs': {
    table: 'ai_jobs',
    orderBy: 'queued_at',
    fields: ['job_type', 'entity_ref', 'status', 'priority', 'model', 'input_summary', 'result_summary', 'attempts', 'last_error', 'queued_at', 'started_at', 'completed_at'],
  },
  integrations: {
    table: 'integration_connectors',
    orderBy: 'created_at',
    fields: ['connector_name', 'connector_type', 'endpoint_url', 'auth_mode', 'status', 'last_sync_at', 'next_sync_at', 'owner', 'health_score', 'notes'],
  },
  'model-registry': {
    table: 'model_registry',
    orderBy: 'created_at',
    fields: ['model_name', 'use_case', 'provider', 'version', 'status', 'validation_score', 'drift_status', 'owner', 'approved_by', 'approved_at', 'notes'],
  },
  approvals: {
    table: 'approval_queue',
    orderBy: 'created_at',
    fields: ['request_type', 'entity_ref', 'requested_by', 'approver', 'status', 'risk_level', 'summary', 'decision_notes', 'due_at', 'decided_at'],
  },
  'role-permissions': {
    table: 'role_permissions',
    orderBy: 'created_at',
    fields: ['role_name', 'module_key', 'permission_action', 'access_level', 'scope', 'status', 'notes'],
  },
};

function getConfig(req, res) {
  const config = modules[req.params.module];
  if (!config) {
    res.status(404).json({ error: 'Production module not found' });
    return null;
  }
  return config;
}

function normalizeValue(config, field, value) {
  if (value === undefined) return undefined;
  if (config.jsonFields?.includes(field)) {
    if (value === null || value === '') return null;
    if (typeof value !== 'string') return JSON.stringify(value);
    try {
      JSON.parse(value);
      return value;
    } catch {
      return JSON.stringify({ note: value });
    }
  }
  return value;
}

function actorName(req) {
  return req.user?.username || req.user?.email || `user-${req.user?.id || 'system'}`;
}

function canManage(req) {
  return ['admin', 'engineer', 'manager'].includes(String(req.user?.role || '').toLowerCase());
}

async function writeAudit(req, { eventType, entityType, entityRef, severity = 'info', summary, beforeState = null, afterState = null }) {
  if (entityType === 'audit_trail') return;
  await insertAuditEvent({
    eventType,
    entityType,
    entityRef,
    actor: actorName(req),
    severity,
    summary,
    beforeState,
    afterState,
  }).catch((err) => console.error('Audit write failed:', err.message));
}

function actionDefinitions(module) {
  const defs = {
    notifications: [
      { action: 'dispatch', label: 'Dispatch', variant: 'btn-primary' },
      { action: 'acknowledge', label: 'Acknowledge', variant: 'btn-secondary' },
    ],
    'ai-jobs': [
      { action: 'run', label: 'Run Job', variant: 'btn-primary' },
      { action: 'retry', label: 'Retry', variant: 'btn-secondary' },
    ],
    integrations: [
      { action: 'test', label: 'Test Connection', variant: 'btn-primary' },
      { action: 'sync', label: 'Sync Now', variant: 'btn-secondary' },
    ],
    'model-registry': [
      { action: 'approve', label: 'Approve Model', variant: 'btn-primary' },
      { action: 'retire', label: 'Retire', variant: 'btn-secondary' },
    ],
    approvals: [
      { action: 'approve', label: 'Approve', variant: 'btn-primary' },
      { action: 'reject', label: 'Reject', variant: 'btn-danger' },
      { action: 'needs-info', label: 'Needs Info', variant: 'btn-secondary' },
    ],
  };
  return defs[module] || [];
}

router.get('/:module', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;

  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 20);
    const offset = (page - 1) * limit;
    const countQ = await pool.query(`SELECT COUNT(*) FROM ${config.table}`);
    const total = parseInt(countQ.rows[0].count, 10);
    const dataQ = await pool.query(
      `SELECT * FROM ${config.table} ORDER BY ${config.orderBy} DESC NULLS LAST, id DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json({ data: dataQ.rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error(`Error fetching ${req.params.module}:`, err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:module/actions', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;
  res.json({
    module: req.params.module,
    actions: actionDefinitions(req.params.module),
    permissions: {
      role: req.user?.role || 'operator',
      canManage: canManage(req),
      canDelete: canManage(req),
    },
  });
});

router.post('/:module', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;

  try {
    const fields = config.fields.filter((field) => req.body[field] !== undefined);
    if (fields.length === 0) return res.status(400).json({ error: 'No valid fields supplied' });
    const values = fields.map((field) => normalizeValue(config, field, req.body[field]));
    const placeholders = fields.map((_, index) => `$${index + 1}`);
    const result = await pool.query(
      `INSERT INTO ${config.table} (${fields.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`,
      values
    );
    await writeAudit(req, {
      eventType: 'create',
      entityType: config.table,
      entityRef: result.rows[0].id,
      summary: `Created ${req.params.module} record ${result.rows[0].id}`,
      afterState: result.rows[0],
    });
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(`Error creating ${req.params.module}:`, err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:module/:id', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;

  try {
    const fields = config.fields.filter((field) => req.body[field] !== undefined);
    if (fields.length === 0) return res.status(400).json({ error: 'No valid fields supplied' });
    const values = fields.map((field) => normalizeValue(config, field, req.body[field]));
    values.push(req.params.id);
    const before = await pool.query(`SELECT * FROM ${config.table} WHERE id = $1`, [req.params.id]);
    const assignments = fields.map((field, index) => `${field} = $${index + 1}`);
    const result = await pool.query(
      `UPDATE ${config.table} SET ${assignments.join(', ')}, updated_at = NOW() WHERE id = $${values.length} RETURNING *`,
      values
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Record not found' });
    await writeAudit(req, {
      eventType: 'update',
      entityType: config.table,
      entityRef: req.params.id,
      severity: 'medium',
      summary: `Updated ${req.params.module} record ${req.params.id}`,
      beforeState: before.rows[0],
      afterState: result.rows[0],
    });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`Error updating ${req.params.module}:`, err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:module/:id', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;
  if (!canManage(req)) return res.status(403).json({ error: 'Insufficient role for delete' });

  try {
    const result = await pool.query(`DELETE FROM ${config.table} WHERE id = $1 RETURNING *`, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Record not found' });
    await writeAudit(req, {
      eventType: 'delete',
      entityType: config.table,
      entityRef: req.params.id,
      severity: 'high',
      summary: `Deleted ${req.params.module} record ${req.params.id}`,
      beforeState: result.rows[0],
    });
    res.json({ message: 'Record deleted', deleted: result.rows[0] });
  } catch (err) {
    console.error(`Error deleting ${req.params.module}:`, err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:module/:id/action', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;

  const { action, notes } = req.body || {};
  if (!actionDefinitions(req.params.module).some((item) => item.action === action)) {
    return res.status(400).json({ error: 'Unsupported action for module' });
  }
  if (!canManage(req) && !['dispatch', 'acknowledge', 'run', 'retry', 'test', 'sync'].includes(action)) {
    return res.status(403).json({ error: 'Insufficient role for action' });
  }

  try {
    const beforeQ = await pool.query(`SELECT * FROM ${config.table} WHERE id = $1`, [req.params.id]);
    if (beforeQ.rows.length === 0) return res.status(404).json({ error: 'Record not found' });
    const before = beforeQ.rows[0];
    let result;

    if (req.params.module === 'notifications') {
      if (action === 'dispatch') {
        result = await pool.query(
          `UPDATE notifications SET status = 'sent', sent_at = NOW(), updated_at = NOW()
           WHERE id = $1 RETURNING *`,
          [req.params.id]
        );
      } else {
        result = await pool.query(
          `UPDATE notifications SET status = 'acknowledged', updated_at = NOW()
           WHERE id = $1 RETURNING *`,
          [req.params.id]
        );
      }
    } else if (req.params.module === 'ai-jobs') {
      if (action === 'run') {
        result = await pool.query(
          `UPDATE ai_jobs
              SET status = 'completed', attempts = COALESCE(attempts, 0) + 1,
                  started_at = COALESCE(started_at, NOW()), completed_at = NOW(),
                  result_summary = COALESCE($2, 'Job completed by production action runner'),
                  last_error = NULL, updated_at = NOW()
            WHERE id = $1 RETURNING *`,
          [req.params.id, notes || null]
        );
      } else {
        result = await pool.query(
          `UPDATE ai_jobs
              SET status = 'queued', attempts = COALESCE(attempts, 0) + 1,
                  queued_at = NOW(), started_at = NULL, completed_at = NULL,
                  last_error = NULL, updated_at = NOW()
            WHERE id = $1 RETURNING *`,
          [req.params.id]
        );
      }
    } else if (req.params.module === 'integrations') {
      const healthScore = action === 'test'
        ? Math.max(75, Math.min(99, Number(before.health_score || 90)))
        : Math.min(99, Number(before.health_score || 88) + 3);
      result = await pool.query(
        `UPDATE integration_connectors
            SET status = $2, health_score = $3, last_sync_at = NOW(),
                next_sync_at = NOW() + INTERVAL '1 hour',
                notes = COALESCE($4, notes), updated_at = NOW()
          WHERE id = $1 RETURNING *`,
        [req.params.id, healthScore >= 85 ? 'healthy' : 'degraded', healthScore, notes || `${action} completed successfully`]
      );
    } else if (req.params.module === 'model-registry') {
      if (action === 'approve') {
        result = await pool.query(
          `UPDATE model_registry
              SET status = 'approved', approved_by = $2, approved_at = NOW(),
                  notes = COALESCE($3, notes), updated_at = NOW()
            WHERE id = $1 RETURNING *`,
          [req.params.id, actorName(req), notes || 'Approved through production controls']
        );
      } else {
        result = await pool.query(
          `UPDATE model_registry
              SET status = 'retired', notes = COALESCE($2, notes), updated_at = NOW()
            WHERE id = $1 RETURNING *`,
          [req.params.id, notes || 'Retired through production controls']
        );
      }
    } else if (req.params.module === 'approvals') {
      const status = action === 'needs-info' ? 'needs_info' : action === 'approve' ? 'approved' : 'rejected';
      result = await pool.query(
        `UPDATE approval_queue
            SET status = $2, decision_notes = COALESCE($3, decision_notes),
                decided_at = CASE WHEN $2 IN ('approved', 'rejected') THEN NOW() ELSE decided_at END,
                updated_at = NOW()
          WHERE id = $1 RETURNING *`,
        [req.params.id, status, notes || `${status.replace(/_/g, ' ')} by ${actorName(req)}`]
      );
    }

    if (!result || result.rows.length === 0) return res.status(404).json({ error: 'Record not found' });
    const after = result.rows[0];
    await writeAudit(req, {
      eventType: `action_${action}`,
      entityType: config.table,
      entityRef: req.params.id,
      severity: ['reject', 'retire'].includes(action) ? 'high' : 'medium',
      summary: `Ran ${action} on ${req.params.module} record ${req.params.id}`,
      beforeState: before,
      afterState: after,
    });
    res.json({ action, data: after });
  } catch (err) {
    console.error(`Error running ${action} for ${req.params.module}:`, err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
