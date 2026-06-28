const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const router = express.Router();
const pool = require('../config/database');
const { insertAuditEvent } = require('../utils/auditHash');

const exportDir = path.join(__dirname, '..', '..', 'uploads', 'exports');

const datasets = {
  wafer_lots: {
    label: 'Wafer Lots',
    table: 'wafer_lots',
    orderBy: 'created_at',
    columns: ['id', 'lot_number', 'product_name', 'technology_node', 'wafer_count', 'priority', 'status', 'customer', 'start_date', 'target_completion_date', 'created_at'],
  },
  wafer_defects: {
    label: 'Wafer Defects',
    table: 'wafer_defects',
    orderBy: 'detected_at',
    columns: ['id', 'wafer_lot_id', 'defect_type', 'severity', 'layer', 'process_step', 'location_x', 'location_y', 'size_um', 'detected_at', 'image_url', 'description'],
  },
  yield_predictions: {
    label: 'Yield Predictions',
    table: 'yield_predictions',
    orderBy: 'predicted_at',
    columns: ['id', 'wafer_lot_id', 'predicted_yield', 'actual_yield', 'model_version', 'prediction_type', 'confidence_interval_low', 'confidence_interval_high', 'predicted_at'],
  },
  root_cause_analyses: {
    label: 'Root Cause Analyses',
    table: 'root_cause_analyses',
    orderBy: 'created_at',
    columns: ['id', 'wafer_lot_id', 'failure_mode', 'root_cause', 'severity', 'status', 'assigned_to', 'corrective_action', 'preventive_action', 'created_at'],
  },
  quality_metrics: {
    label: 'Quality Metrics',
    table: 'quality_metrics',
    orderBy: 'measured_at',
    columns: ['id', 'wafer_lot_id', 'metric_name', 'metric_value', 'unit', 'target_value', 'lower_spec_limit', 'upper_spec_limit', 'process_step', 'equipment_id', 'cpk', 'cp', 'measured_at'],
  },
  spc_alerts: {
    label: 'SPC Alerts',
    table: 'spc_alerts',
    orderBy: 'triggered_at',
    columns: ['id', 'equipment_id', 'parameter_name', 'rule_violated', 'current_value', 'control_limit_upper', 'control_limit_lower', 'severity', 'process_step', 'status', 'triggered_at'],
  },
  audit_trail: {
    label: 'Audit Trail',
    table: 'audit_trail',
    orderBy: 'created_at',
    columns: ['id', 'event_type', 'entity_type', 'entity_ref', 'actor', 'severity', 'summary', 'previous_hash', 'audit_hash', 'created_at'],
  },
  ai_jobs: {
    label: 'AI Jobs',
    table: 'ai_jobs',
    orderBy: 'queued_at',
    columns: ['id', 'job_type', 'entity_ref', 'status', 'priority', 'model', 'attempts', 'last_error', 'queued_at', 'completed_at'],
  },
  notifications: {
    label: 'Notifications',
    table: 'notifications',
    orderBy: 'created_at',
    columns: ['id', 'channel', 'recipient', 'subject', 'priority', 'status', 'related_entity', 'scheduled_at', 'sent_at', 'created_at'],
  },
  approvals: {
    label: 'Approvals',
    table: 'approval_queue',
    orderBy: 'created_at',
    columns: ['id', 'request_type', 'entity_ref', 'requested_by', 'approver', 'status', 'risk_level', 'summary', 'due_at', 'decided_at', 'created_at'],
  },
};

function actorName(req) {
  return req.user?.username || req.user?.email || `user-${req.user?.id || 'system'}`;
}

async function writeExportAudit(req, summary, entityRef = 'evidence-exports', afterState = null) {
  await insertAuditEvent({
    eventType: 'export',
    entityType: 'evidence_exports',
    entityRef,
    actor: actorName(req),
    severity: 'medium',
    summary,
    afterState,
  }).catch((err) => console.error('Evidence export audit failed:', err.message));
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(rows, columns) {
  const header = columns.map(csvEscape).join(',');
  const body = rows.map((row) => columns.map((column) => csvEscape(row[column])).join(','));
  return [header, ...body].join('\n');
}

async function countTable(table) {
  const result = await pool.query(`SELECT COUNT(*)::int AS count FROM ${table}`);
  return result.rows[0]?.count || 0;
}

async function lotEvidence(lotId) {
  const lotQ = await pool.query(
    `SELECT * FROM wafer_lots WHERE lot_number = $1 OR id::text = $1 LIMIT 1`,
    [lotId]
  );
  const lot = lotQ.rows[0] || null;
  const lotNumber = lot?.lot_number || lotId;
  const lotRefs = [lotId, lotNumber].filter(Boolean);

  const [
    defects,
    predictions,
    metrics,
    rootCauses,
    warRooms,
    audit,
    aiResults,
    alerts,
  ] = await Promise.all([
    pool.query(`SELECT * FROM wafer_defects WHERE wafer_lot_id = ANY($1) ORDER BY detected_at DESC NULLS LAST, id DESC`, [lotRefs]),
    pool.query(`SELECT * FROM yield_predictions WHERE wafer_lot_id = ANY($1) ORDER BY predicted_at DESC NULLS LAST, id DESC`, [lotRefs]),
    pool.query(`SELECT * FROM quality_metrics WHERE wafer_lot_id = ANY($1) ORDER BY measured_at DESC NULLS LAST, id DESC`, [lotRefs]),
    pool.query(`SELECT * FROM root_cause_analyses WHERE wafer_lot_id = ANY($1) ORDER BY created_at DESC NULLS LAST, id DESC`, [lotRefs]),
    pool.query(`SELECT * FROM excursion_war_rooms WHERE lot_id = ANY($1) ORDER BY created_at DESC NULLS LAST, id DESC`, [lotRefs]),
    pool.query(
      `SELECT * FROM audit_trail
       WHERE entity_ref = ANY($1)
          OR after_state::text ILIKE $2
          OR before_state::text ILIKE $2
       ORDER BY created_at DESC NULLS LAST, id DESC
       LIMIT 100`,
      [lotRefs, `%${lotNumber}%`]
    ),
    pool.query(`SELECT * FROM ai_results WHERE prompt_summary ILIKE $1 OR result::text ILIKE $1 ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 50`, [`%${lotNumber}%`]),
    pool.query(`SELECT * FROM spc_alerts WHERE description ILIKE $1 OR notes ILIKE $1 ORDER BY triggered_at DESC NULLS LAST, id DESC LIMIT 50`, [`%${lotNumber}%`]),
  ]);

  return {
    generated_at: new Date().toISOString(),
    package_type: 'lot_evidence',
    lot_id: lotId,
    lot_number: lotNumber,
    lot,
    evidence_counts: {
      defects: defects.rowCount,
      yield_predictions: predictions.rowCount,
      quality_metrics: metrics.rowCount,
      root_cause_analyses: rootCauses.rowCount,
      war_rooms: warRooms.rowCount,
      audit_events: audit.rowCount,
      ai_results: aiResults.rowCount,
      spc_alerts: alerts.rowCount,
    },
    defects: defects.rows,
    yield_predictions: predictions.rows,
    quality_metrics: metrics.rows,
    root_cause_analyses: rootCauses.rows,
    excursion_war_rooms: warRooms.rows,
    audit_trail: audit.rows,
    ai_results: aiResults.rows,
    spc_alerts: alerts.rows,
  };
}

router.get('/datasets', (req, res) => {
  res.json({
    datasets: Object.entries(datasets).map(([key, config]) => ({
      key,
      label: config.label,
      columns: config.columns,
    })),
  });
});

router.get('/summary', async (req, res) => {
  try {
    const entries = await Promise.all(
      Object.entries(datasets).map(async ([key, config]) => ({
        key,
        label: config.label,
        count: await countTable(config.table),
        columns: config.columns,
      }))
    );

    const lotsQ = await pool.query(
      `SELECT id, lot_number, product_name, customer, status, priority, created_at
       FROM wafer_lots
       ORDER BY created_at DESC NULLS LAST, id DESC
       LIMIT 100`
    );

    res.json({
      generated_at: new Date().toISOString(),
      datasets: entries,
      lots: lotsQ.rows,
      capabilities: [
        'lot_evidence_package',
        'dataset_csv_export',
        'json_backup_bundle',
      ],
    });
  } catch (err) {
    console.error('Evidence export summary failed:', err);
    res.status(500).json({ error: 'Failed to load evidence export summary' });
  }
});

router.get('/package/:lotId', async (req, res) => {
  try {
    const evidence = await lotEvidence(req.params.lotId);
    await writeExportAudit(req, `Downloaded evidence package for lot ${evidence.lot_number}`, evidence.lot_number, {
      evidence_counts: evidence.evidence_counts,
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="lot-evidence-${evidence.lot_number}.json"`);
    res.json(evidence);
  } catch (err) {
    console.error('Lot evidence package failed:', err);
    res.status(500).json({ error: 'Failed to build evidence package' });
  }
});

router.get('/csv/:dataset', async (req, res) => {
  const config = datasets[req.params.dataset];
  if (!config) return res.status(404).json({ error: 'Dataset not found' });

  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 5000, 25000);
    const result = await pool.query(
      `SELECT ${config.columns.join(', ')}
       FROM ${config.table}
       ORDER BY ${config.orderBy} DESC NULLS LAST, id DESC
       LIMIT $1`,
      [limit]
    );
    const csv = toCsv(result.rows, config.columns);
    await writeExportAudit(req, `Downloaded CSV export for ${config.label}`, req.params.dataset, {
      dataset: req.params.dataset,
      row_count: result.rowCount,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.dataset}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error(`CSV export failed for ${req.params.dataset}:`, err);
    res.status(500).json({ error: 'Failed to export dataset CSV' });
  }
});

router.post('/backup', async (req, res) => {
  const requested = Array.isArray(req.body?.datasets) && req.body.datasets.length
    ? req.body.datasets
    : Object.keys(datasets);
  const selected = requested.filter((key) => datasets[key]);
  if (!selected.length) return res.status(400).json({ error: 'No valid datasets requested' });

  try {
    await fs.mkdir(exportDir, { recursive: true });
    const backup = {
      generated_at: new Date().toISOString(),
      package_type: 'fab_yield_json_backup',
      datasets: {},
    };

    for (const key of selected) {
      const config = datasets[key];
      const result = await pool.query(
        `SELECT * FROM ${config.table} ORDER BY ${config.orderBy} DESC NULLS LAST, id DESC LIMIT 25000`
      );
      backup.datasets[key] = {
        label: config.label,
        row_count: result.rowCount,
        rows: result.rows,
      };
    }

    const filename = `fab-yield-backup-${Date.now()}.json`;
    const filePath = path.join(exportDir, filename);
    await fs.writeFile(filePath, JSON.stringify(backup, null, 2), 'utf8');
    await writeExportAudit(req, `Created JSON backup with ${selected.length} datasets`, filename, {
      datasets: selected,
      download_url: `/uploads/exports/${filename}`,
    });

    res.status(201).json({
      message: 'Backup created',
      filename,
      download_url: `/uploads/exports/${filename}`,
      dataset_count: selected.length,
      datasets: selected,
    });
  } catch (err) {
    console.error('Backup export failed:', err);
    res.status(500).json({ error: 'Failed to create backup' });
  }
});

module.exports = router;
