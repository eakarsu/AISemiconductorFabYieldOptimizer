const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { callOpenRouter, parseAIJson } = require('./aiHelper');

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function midpoint(lower, upper, current) {
  const low = toNumber(lower, null);
  const high = toNumber(upper, null);
  if (low !== null && high !== null) return Number(((low + high) / 2).toFixed(3));
  return current;
}

function buildFallbackOptimization({ processStep, equipmentContext, effectiveEquipment, effectiveParameters, targetYield }) {
  const params = effectiveParameters.slice(0, 5).map((param) => {
    const current = toNumber(param.current_value ?? param.target_value, param.current_value ?? param.target_value ?? '-');
    return {
      name: param.parameter_name,
      current_value: current,
      recommended_value: midpoint(param.lower_limit, param.upper_limit, current),
      unit: param.unit || '',
      reasoning: `Use the qualified control-window midpoint as the first safe DOE setpoint for ${param.parameter_name}. Validate with witness wafers before production release.`,
    };
  });

  return {
    optimization_analysis: {
      process_step: processStep || 'Not specified',
      equipment: effectiveEquipment?.equipment_name
        ? `${effectiveEquipment.equipment_name} (${equipmentContext})`
        : equipmentContext || 'Not specified',
      target_yield: `${targetYield || 'not specified'}%`,
      data_source: 'PostgreSQL process parameter rows',
    },
    optimized_parameters: params,
    expected_yield_improvement: params.length > 0 ? '1.5% to 3.0% after DOE validation' : 'Not estimated',
    confidence: params.length > 0 ? 0.62 : 0.25,
    risk_assessment: [
      'Recommendations are bounded by existing lower and upper control limits.',
      'Run engineering lots or witness wafers before production rollout.',
      'Do not release changes if SPC drift or defect density worsens after the first split lot.',
    ],
    implementation_notes: [
      'Review current control limits and tool qualification status.',
      'Apply midpoint setpoints to a small DOE or split-lot validation.',
      'Compare yield, metrology, defect density, and SPC stability against baseline.',
      'Promote only validated setpoints to production recipes.',
    ],
    parser_warning: 'OpenRouter returned non-parseable structured output, so this fallback report was generated from database rows.',
  };
}

// GET /api/process-parameters - Get all process parameters
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const countQ = await pool.query('SELECT COUNT(*) FROM process_parameters');
    const total = parseInt(countQ.rows[0].count);
    const dataQ = await pool.query('SELECT * FROM process_parameters ORDER BY created_at DESC LIMIT $1 OFFSET $2', [limit, offset]);
    res.json({ data: dataQ.rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error('Error fetching process parameters:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/process-parameters/:id - Get process parameter by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM process_parameters WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Process parameter not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching process parameter:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/process-parameters - Create a new process parameter
router.post('/', async (req, res) => {
  try {
    const {
      recipe_id, parameter_name, target_value, lower_limit, upper_limit,
      unit, process_step, equipment_id, measurement_frequency
    } = req.body;

    const result = await pool.query(
      `INSERT INTO process_parameters
       (recipe_id, parameter_name, target_value, lower_limit, upper_limit,
        unit, process_step, equipment_id, measurement_frequency, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       RETURNING *`,
      [recipe_id, parameter_name, target_value, lower_limit, upper_limit,
       unit, process_step, equipment_id, measurement_frequency]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating process parameter:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/process-parameters/:id - Update a process parameter
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      recipe_id, parameter_name, target_value, lower_limit, upper_limit,
      unit, process_step, equipment_id, measurement_frequency
    } = req.body;

    const result = await pool.query(
      `UPDATE process_parameters SET
       recipe_id = COALESCE($1, recipe_id),
       parameter_name = COALESCE($2, parameter_name),
       target_value = COALESCE($3, target_value),
       lower_limit = COALESCE($4, lower_limit),
       upper_limit = COALESCE($5, upper_limit),
       unit = COALESCE($6, unit),
       process_step = COALESCE($7, process_step),
       equipment_id = COALESCE($8, equipment_id),
       measurement_frequency = COALESCE($9, measurement_frequency),
       updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [recipe_id, parameter_name, target_value, lower_limit, upper_limit,
       unit, process_step, equipment_id, measurement_frequency, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Process parameter not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating process parameter:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/process-parameters/:id - Delete a process parameter
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM process_parameters WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Process parameter not found' });
    }

    res.json({ message: 'Process parameter deleted successfully', deleted: result.rows[0] });
  } catch (err) {
    console.error('Error deleting process parameter:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/process-parameters/optimize - AI-powered parameter optimization
router.post('/optimize', async (req, res) => {
  try {
    const {
      process_step,
      equipment_type,
      equipment_id,
      current_parameters,
      target_yield,
      constraints,
      equipment_details,
    } = req.body;
    const equipmentContext = equipment_type || equipment_id;
    let effectiveParameters = Array.isArray(current_parameters) ? current_parameters : [];

    if (effectiveParameters.length === 0 && (process_step || equipmentContext)) {
      const dbParams = await pool.query(
        `SELECT recipe_id, parameter_name, target_value AS current_value, lower_limit, upper_limit,
                unit, process_step, equipment_id, measurement_frequency
           FROM process_parameters
          WHERE ($1::text IS NULL OR LOWER(process_step) = LOWER($1))
            AND ($2::text IS NULL OR equipment_id = $2)
          ORDER BY recipe_id, parameter_name
          LIMIT 50`,
        [process_step || null, equipmentContext || null]
      );
      effectiveParameters = dbParams.rows;
    }

    let effectiveEquipment = equipment_details || null;
    if (!effectiveEquipment && equipmentContext) {
      const eqResult = await pool.query(
        `SELECT equipment_name, equipment_type, manufacturer, model_number, serial_number,
                location, bay, status, specifications
           FROM equipment_inventory
          WHERE serial_number = $1 OR id::text = $1
          LIMIT 1`,
        [String(equipmentContext)]
      );
      effectiveEquipment = eqResult.rows[0] || null;
    }

    const systemPrompt = `You are an expert semiconductor process engineer AI specializing in process parameter optimization for advanced fab operations. You understand the complex interdependencies between process parameters and their effects on yield, uniformity, and device performance.

Your knowledge covers:
- CVD/PVD deposition: temperature, pressure, gas flows, RF power, deposition rate
- Etching (RIE/ICP): etch rate, selectivity, uniformity, gas chemistry, bias power
- Lithography: exposure dose, focus, overlay, CD uniformity
- CMP: downforce, platen speed, slurry flow, removal rate, within-wafer non-uniformity
- Implantation: energy, dose, tilt, twist, beam current
- Diffusion/Anneal: temperature profile, ramp rates, soak time, ambient gas
- Wet processing: chemical concentrations, temperature, time, rinse parameters

When optimizing, consider:
- Parameter interactions and coupling effects
- Equipment-specific limitations and capabilities
- Process window margins and Cpk requirements
- Defect generation risks at extreme parameter values
- Throughput implications of parameter changes

Respond only in valid JSON. Do not wrap JSON in markdown. Keep the response concise.
Return this schema:
- optimization_analysis: { process_step, equipment, target_yield, data_source }
- optimized_parameters: Array of max 5 { name, current_value, recommended_value, unit, reasoning }
- expected_yield_improvement: Estimated percentage improvement
- confidence: 0-1 confidence in recommendations
- risk_assessment: Array of max 4 concise risks
- implementation_notes: Array of max 5 concise steps

If some ideal inputs are missing, still produce cautious recommendations from the provided PostgreSQL current parameter rows and explain the assumptions. Only return insufficient_data when no usable current parameters exist.`;

    const userMessage = `Optimize process parameters for:
- Process Step: ${process_step}
- Equipment Type/ID: ${equipmentContext}
- Equipment Details: ${JSON.stringify(effectiveEquipment || 'not provided')}
- Current Parameters From PostgreSQL: ${JSON.stringify(effectiveParameters)}
- Target Yield: ${target_yield}%
- Constraints: ${JSON.stringify(constraints || 'none')}`;

    const aiResponse = await callOpenRouter(systemPrompt, userMessage, null, { max_tokens: 3500 });

    const optimization = parseAIJson(aiResponse) || buildFallbackOptimization({
      processStep: process_step,
      equipmentContext,
      effectiveEquipment,
      effectiveParameters,
      targetYield: target_yield,
    });

    res.json({
      process_step,
      equipment_type: equipmentContext,
      parameter_count: effectiveParameters.length,
      optimization,
    });
  } catch (err) {
    console.error('Error optimizing parameters:', err);
    res.status(500).json({ error: 'AI optimization failed', details: err.message });
  }
});

module.exports = router;
