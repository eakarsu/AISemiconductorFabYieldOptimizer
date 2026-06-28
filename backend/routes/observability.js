const express = require('express');
const router = express.Router();
const pool = require('../config/database');

async function scalar(query, params = []) {
  const result = await pool.query(query, params);
  return Number(result.rows[0]?.value || 0);
}

router.get('/summary', async (req, res) => {
  try {
    const [
      lots,
      tools,
      activeAlerts,
      queuedJobs,
      failedJobs,
      degradedConnectors,
      pendingApprovals,
      failedNotifications,
      auditRecords,
      hashedAudits,
    ] = await Promise.all([
      scalar('SELECT COUNT(*) AS value FROM wafer_lots'),
      scalar('SELECT COUNT(*) AS value FROM equipment_inventory'),
      scalar("SELECT COUNT(*) AS value FROM spc_alerts WHERE status IN ('active', 'open', 'detected')"),
      scalar("SELECT COUNT(*) AS value FROM ai_jobs WHERE status IN ('queued', 'retrying', 'running')"),
      scalar("SELECT COUNT(*) AS value FROM ai_jobs WHERE status = 'failed'"),
      scalar("SELECT COUNT(*) AS value FROM integration_connectors WHERE status IN ('degraded', 'failed')"),
      scalar("SELECT COUNT(*) AS value FROM approval_queue WHERE status IN ('pending', 'needs_info')"),
      scalar("SELECT COUNT(*) AS value FROM notifications WHERE status = 'failed'"),
      scalar('SELECT COUNT(*) AS value FROM audit_trail'),
      scalar('SELECT COUNT(*) AS value FROM audit_trail WHERE audit_hash IS NOT NULL'),
    ]);

    const recentAudit = await pool.query(
      `SELECT id, event_type, entity_type, entity_ref, actor, severity, summary, created_at
         FROM audit_trail
        ORDER BY created_at DESC, id DESC
        LIMIT 8`
    );
    const connectorHealth = await pool.query(
      `SELECT connector_name, connector_type, status, health_score, last_sync_at
         FROM integration_connectors
        ORDER BY health_score ASC NULLS LAST, updated_at DESC NULLS LAST
        LIMIT 8`
    );
    const aiJobStatus = await pool.query(
      `SELECT status, COUNT(*)::int AS count
         FROM ai_jobs
        GROUP BY status
        ORDER BY count DESC`
    );

    const systemStatus = failedJobs > 0 || degradedConnectors > 2 || failedNotifications > 0
      ? 'degraded'
      : queuedJobs > 5 || pendingApprovals > 5
        ? 'watch'
        : 'healthy';

    res.json({
      systemStatus,
      generatedAt: new Date().toISOString(),
      metrics: {
        lots,
        tools,
        activeAlerts,
        queuedJobs,
        failedJobs,
        degradedConnectors,
        pendingApprovals,
        failedNotifications,
        auditRecords,
        hashedAudits,
        auditHashCoveragePct: auditRecords ? Math.round((hashedAudits / auditRecords) * 100) : 100,
      },
      aiJobStatus: aiJobStatus.rows,
      connectorHealth: connectorHealth.rows,
      recentAudit: recentAudit.rows,
    });
  } catch (err) {
    console.error('Observability summary error:', err);
    res.status(500).json({ error: 'Observability summary failed', details: err.message });
  }
});

module.exports = router;
