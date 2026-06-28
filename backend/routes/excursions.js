const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { callOpenRouter, parseAIJson } = require('./aiHelper');
const { aiRateLimiter } = require('../middleware/rateLimiter');

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toConfidence(value, fallback = 0.7) {
  const parsed = toNumber(value, fallback);
  if (parsed > 1) return Math.min(parsed / 100, 1);
  if (parsed < 0) return 0;
  return parsed;
}

function buildFallbackWarRoom(lotId, lot, defects, spcAlerts, aiResponse) {
  const topDefects = defects.slice(0, 3);
  const topAlerts = spcAlerts.slice(0, 5);
  const severityRank = ['low', 'medium', 'high', 'critical'];
  const highestSeverity = [...topDefects.map((d) => d.severity), ...topAlerts.map((a) => a.severity)]
    .filter(Boolean)
    .sort((a, b) => severityRank.indexOf(String(b).toLowerCase()) - severityRank.indexOf(String(a).toLowerCase()))[0] || 'high';

  return {
    excursion_summary: `War room analysis for ${lotId}${lot.product_name ? ` (${lot.product_name})` : ''}. The AI response could not be parsed as strict JSON, so this structured report was generated from PostgreSQL lot, defect, and SPC alert data. Review the source AI narrative in monitoring logs if deeper context is needed.`,
    severity_level: String(highestSeverity).toLowerCase(),
    estimated_yield_impact_percent: highestSeverity === 'critical' ? 25 : highestSeverity === 'high' ? 15 : 8,
    cause_chain: topDefects.length > 0 ? topDefects.map((defect, index) => ({
      step: index + 1,
      cause: `${defect.process_step || 'Process'} ${defect.defect_type || 'defect'} on ${defect.layer || 'unknown layer'}`,
      evidence: defect.description || `Defect detected at ${defect.detected_at || 'unknown time'}`,
      confidence: 0.72,
    })) : topAlerts.slice(0, 3).map((alert, index) => ({
      step: index + 1,
      cause: `${alert.equipment_id || 'Equipment'} ${alert.alert_type || 'SPC alert'}`,
      evidence: alert.message || alert.description || `SPC alert severity ${alert.severity || 'unknown'}`,
      confidence: 0.68,
    })),
    suspect_tools: topAlerts.map((alert) => ({
      equipment_id: alert.equipment_id || 'Unassigned',
      reason: alert.message || alert.description || `Active SPC alert with severity ${alert.severity || 'unknown'}`,
      confidence: 0.7,
      action: 'Inspect tool state, recent maintenance, recipe drift, and hold downstream lots until disposition is complete.',
    })),
    recommended_actions: [
      { priority: 1, action: `Place ${lotId} and related downstream lots on quality hold`, owner: 'Fab Ops Lead', timeline: 'Immediate', expected_impact: 'Prevents additional excursion exposure' },
      { priority: 2, action: 'Review top defect records and active SPC alerts for common process step or equipment linkage', owner: 'Yield Engineer', timeline: 'Today', expected_impact: 'Narrows root cause candidates' },
      { priority: 3, action: 'Run tool qualification and witness wafer checks for suspect equipment', owner: 'Equipment Engineering', timeline: '24 hours', expected_impact: 'Confirms containment readiness' },
    ],
    lots_at_risk: [lotId],
    containment_steps: [
      'Hold affected wafers until engineering disposition is complete.',
      'Suspend suspect recipes or tools if repeat alerts are active.',
      'Capture defect images, SPC charts, recipe revisions, and maintenance records for review.',
    ],
    monitoring_plan: 'Track SPC alerts, post-process defect density, and metrology deltas for the next 24 hours.',
    parser_warning: 'OpenRouter returned a response that was not strict parseable JSON; fallback report generated.',
    ai_excerpt: String(aiResponse || '').slice(0, 600),
  };
}

// POST /api/excursions/:lotId/war-room
router.post('/:lotId/war-room', aiRateLimiter, async (req, res) => {
  try {
    const { lotId } = req.params;

    // Fetch lot info
    const lotResult = await pool.query('SELECT * FROM wafer_lots WHERE lot_number=$1 OR id::text=$1', [lotId]);
    const lot = lotResult.rows[0] || { lot_number: lotId };

    // Fetch recent equipment maintenance logs as proxy for equipment logs
    const equipLogs = await pool.query('SELECT * FROM maintenance_schedules ORDER BY scheduled_date DESC LIMIT 10');

    // Fetch recipe history (process recipes used recently)
    const recipeHistory = await pool.query('SELECT * FROM process_recipes ORDER BY updated_at DESC LIMIT 5');

    // Fetch related SPC alerts (active/unacknowledged)
    const spcAlerts = await pool.query("SELECT * FROM spc_alerts WHERE status='active' ORDER BY triggered_at DESC LIMIT 8");

    // Fetch defects for this lot
    const defects = await pool.query('SELECT * FROM wafer_defects WHERE wafer_lot_id=$1 ORDER BY detected_at DESC LIMIT 8', [lotId]);

    const systemPrompt = `You are an expert semiconductor yield excursion war room AI. Your job is to perform rapid root cause analysis during active yield excursions.
Analyze all available data and produce a concise structured cause chain with suspect tools and recommended actions.
Respond only in valid JSON format. Do not wrap JSON in markdown. Keep arrays short: max 4 cause_chain, max 4 suspect_tools, max 5 recommended_actions, max 5 containment_steps.`;

    const userMessage = `EXCURSION WAR ROOM ANALYSIS for Lot: ${lotId}

Lot Information: ${JSON.stringify(lot)}

Defects Found: ${JSON.stringify(defects.rows)}

Active SPC Alerts: ${JSON.stringify(spcAlerts.rows)}

Equipment Maintenance History: ${JSON.stringify(equipLogs.rows.slice(0, 6))}

Recent Recipe History: ${JSON.stringify(recipeHistory.rows.slice(0, 4))}

Provide structured war room analysis as JSON:
{
  "excursion_summary": string,
  "severity_level": "critical|high|medium|low",
  "estimated_yield_impact_percent": number,
  "cause_chain": [
    { "step": number, "cause": string, "evidence": string, "confidence": number }
  ],
  "suspect_tools": [
    { "equipment_id": string, "reason": string, "confidence": number, "action": string }
  ],
  "recommended_actions": [
    { "priority": number, "action": string, "owner": string, "timeline": string, "expected_impact": string }
  ],
  "lots_at_risk": string[],
  "containment_steps": string[],
  "monitoring_plan": string
}`;

    const aiResponse = await callOpenRouter(systemPrompt, userMessage, null, { max_tokens: 3500 });
    const parsedWarRoom = parseAIJson(aiResponse);
    const warRoom = parsedWarRoom || buildFallbackWarRoom(lotId, lot, defects.rows, spcAlerts.rows, aiResponse);

    warRoom.cause_chain = Array.isArray(warRoom.cause_chain) ? warRoom.cause_chain.slice(0, 4).map((item, index) => ({
      step: item.step || index + 1,
      cause: item.cause || item.title || 'Potential process cause',
      evidence: item.evidence || item.reason || 'Evidence not specified',
      confidence: toConfidence(item.confidence, 0.7),
    })) : [];
    warRoom.suspect_tools = Array.isArray(warRoom.suspect_tools) ? warRoom.suspect_tools.slice(0, 4).map((item) => ({
      equipment_id: item.equipment_id || item.tool_id || 'Unassigned',
      reason: item.reason || 'Tool should be reviewed against excursion data.',
      confidence: toConfidence(item.confidence, 0.7),
      action: item.action || 'Review maintenance, recipe, and SPC history.',
    })) : [];
    warRoom.recommended_actions = Array.isArray(warRoom.recommended_actions) ? warRoom.recommended_actions.slice(0, 5).map((item, index) => ({
      priority: toNumber(item.priority, index + 1),
      action: item.action || 'Review excursion data',
      owner: item.owner || 'Yield Engineering',
      timeline: item.timeline || 'Today',
      expected_impact: item.expected_impact || 'Improves containment and root-cause confidence',
    })) : [];
    warRoom.lots_at_risk = Array.isArray(warRoom.lots_at_risk) ? warRoom.lots_at_risk.slice(0, 8) : [lotId];
    warRoom.containment_steps = Array.isArray(warRoom.containment_steps) ? warRoom.containment_steps.slice(0, 5) : [];
    warRoom.severity_level = warRoom.severity_level || 'high';
    warRoom.estimated_yield_impact_percent = toNumber(warRoom.estimated_yield_impact_percent, 10);

    // Persist to excursion_war_rooms
    const saved = await pool.query(
      `INSERT INTO excursion_war_rooms (lot_id,cause_chain,suspect_tools,recommended_actions,ai_raw_response) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [lotId, JSON.stringify(warRoom.cause_chain), JSON.stringify(warRoom.suspect_tools), JSON.stringify(warRoom.recommended_actions), aiResponse]
    );

    // Persist to ai_results
    await pool.query(
      `INSERT INTO ai_results (endpoint,entity_type,user_id,prompt_summary,result,model) VALUES ($1,$2,$3,$4,$5,$6)`,
      ['/excursions/war-room', 'excursion', req.user.id, `War room lot: ${lotId}`, JSON.stringify(warRoom), 'anthropic/claude-3-5-sonnet-20241022']
    );

    res.json({ lot_id: lotId, war_room_id: saved.rows[0].id, analysis: warRoom });
  } catch (err) {
    console.error('War room error:', err);
    res.status(500).json({ error: 'War room analysis failed', details: err.message });
  }
});

// GET /api/excursions/:lotId/war-room - list past war rooms for lot
router.get('/:lotId/war-room', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM excursion_war_rooms WHERE lot_id=$1 ORDER BY created_at DESC', [req.params.lotId]);
    res.json({ data: result.rows });
  } catch (err) { res.status(500).json({ error: 'Internal server error' }); }
});

module.exports = router;
