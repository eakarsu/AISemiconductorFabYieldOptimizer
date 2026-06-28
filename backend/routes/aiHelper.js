const axios = require('axios');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function callOpenRouter(systemPrompt, userMessage, imageBase64 = null, options = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured');
  }
  const model = String(process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini').replace(/^["']|["']$/g, '');
  const messages = [{ role: 'system', content: systemPrompt }];

  if (imageBase64) {
    messages.push({
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
        { type: 'text', text: userMessage },
      ],
    });
  } else {
    messages.push({ role: 'user', content: userMessage });
  }

  const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
    model,
    messages,
    temperature: 0.7,
    max_tokens: options.max_tokens || 2000,
  }, {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.CLIENT_URL || 'http://localhost:3000',
      'X-Title': 'Semiconductor Fab Yield Optimizer',
    },
  });
  return response.data.choices[0].message.content;
}

/**
 * 3-strategy JSON parser:
 * 1. Direct JSON.parse
 * 2. Extract JSON block from markdown
 * 3. Extract first {...} or [...] substring
 */
function parseAIJson(raw) {
  if (typeof raw !== 'string') return raw && typeof raw === 'object' ? raw : null;
  const trimmed = raw.trim();

  // Strategy 1: direct parse
  try {
    return JSON.parse(trimmed);
  } catch (_) {}

  // Strategy 2: markdown code block extraction
  const mdMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (mdMatch) {
    try {
      return JSON.parse(mdMatch[1].trim());
    } catch (_) {}
  }

  // Strategy 2b: markdown opening fence without closing fence
  const unfenced = trimmed.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(unfenced);
  } catch (_) {}

  // Strategy 3: find first balanced { or [
  const start = unfenced.search(/[{\[]/);
  if (start !== -1) {
    const opener = unfenced[start];
    const closer = opener === '{' ? '}' : ']';
    let depth = 0;
    for (let i = start; i < unfenced.length; i++) {
      if (unfenced[i] === opener) depth++;
      if (unfenced[i] === closer) depth--;
      if (depth === 0) {
        try {
          return JSON.parse(unfenced.slice(start, i + 1));
        } catch (_) {
          break;
        }
      }
    }
  }

  return null;
}

module.exports = { callOpenRouter, parseAIJson };
