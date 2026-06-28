const express = require('express');
const { callOpenRouter, parseAIJson } = require('./aiHelper');
const { aiRateLimiter } = require('../middleware/rateLimiter');

function fallbackReport(featureName, input, rawResponse) {
  return {
    summary: `${featureName} completed with a structured fallback report.`,
    prioritized_action_plan: [
      {
        priority: 1,
        action: 'Review the supplied operating context and confirm the affected lot, recipe, tool, and owner.',
        expected_impact: 'Improves decision quality before production execution.',
      },
      {
        priority: 2,
        action: 'Run a bounded validation using recent PostgreSQL fab records and compare against SPC limits.',
        expected_impact: 'Reduces risk of acting on incomplete or stale data.',
      },
      {
        priority: 3,
        action: 'Create an approval record for any production recipe, model, or tool-state change.',
        expected_impact: 'Maintains auditability and operational control.',
      },
    ],
    key_risks: [
      'Input context may be incomplete.',
      'Recommendations should be validated before production release.',
      'Tool, lot, and recipe references should be cross-checked against live fab records.',
    ],
    assumptions: [
      'The requester needs a practical operating recommendation.',
      'Production changes require approval and audit traceability.',
    ],
    follow_up_questions: [
      'Which wafer lot, tool, or recipe is in scope?',
      'What recent defect, metrology, or SPC trend triggered this request?',
      'Who owns approval for the recommended action?',
    ],
    input_reviewed: String(input || '').slice(0, 500),
    parser_note: rawResponse ? 'AI output was not strict JSON, so a structured fallback was generated.' : undefined,
  };
}

function createCustomFeatureRoute({ featureName, featureDescription }) {
  const router = express.Router();

  router.post('/', aiRateLimiter, async (req, res) => {
    try {
      const { input } = req.body || {};
      if (!input || !String(input).trim()) {
        return res.status(400).json({ error: 'Input is required' });
      }

      const systemPrompt = `You are a senior semiconductor fab operations copilot.
Feature: ${featureName}
Purpose: ${featureDescription}

Return only valid JSON. Do not wrap JSON in markdown.
Use this concise schema:
{
  "summary": string,
  "prioritized_action_plan": [{"priority": number, "action": string, "owner": string, "expected_impact": string}],
  "key_risks": string[],
  "assumptions": string[],
  "follow_up_questions": string[],
  "confidence": number
}`;

      const userMessage = `Analyze this request for ${featureName}:\n\n${input}`;
      const rawResponse = await callOpenRouter(systemPrompt, userMessage, null, { max_tokens: 2500 });
      const parsed = parseAIJson(rawResponse);
      const report = parsed || fallbackReport(featureName, input, rawResponse);

      res.json({
        feature: featureName,
        result: report,
      });
    } catch (err) {
      console.error(`${featureName} custom feature error:`, err);
      res.status(500).json({ error: 'Custom AI feature failed', details: err.message });
    }
  });

  return router;
}

module.exports = { createCustomFeatureRoute };
