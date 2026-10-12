import React from 'react';
import JsonReport from './JsonReport';

function parseJsonLike(value) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();

  const parseCandidate = (candidate) => {
    const text = candidate.trim();
    if (!/^[\[{]/.test(text)) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    const parsedFence = parseCandidate(fenced[1]);
    if (parsedFence !== null) return parsedFence;
  }

  const unfenced = trimmed
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  const directParsed = parseCandidate(unfenced);
  if (directParsed !== null) return directParsed;

  const start = unfenced.search(/[{\[]/);
  if (start === -1) return value;
  const opener = unfenced[start];
  const closer = opener === '{' ? '}' : ']';
  let depth = 0;
  for (let i = start; i < unfenced.length; i += 1) {
    if (unfenced[i] === opener) depth += 1;
    if (unfenced[i] === closer) depth -= 1;
    if (depth === 0) {
      const parsedSlice = parseCandidate(unfenced.slice(start, i + 1));
      if (parsedSlice !== null) return parsedSlice;
      break;
    }
  }

  return value;
}

function fallbackStructuredText(value) {
  const text = String(value || '').trim();
  const looksLikeJson = /^```(?:json)?/i.test(text) || /^[\[{]/.test(text.replace(/^```(?:json)?/i, '').trim());
  if (looksLikeJson) {
    return {
      response_status: 'Structured output unavailable',
      summary: 'The AI returned malformed structured data. The backend now generates a professional fallback report instead of exposing raw JSON. Restart the app if this message persists.',
    };
  }
  return { response: text.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim() };
}

function normalizeResult(input) {
  const parsed = parseJsonLike(input);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return parsed;
  const metadata = {
    ...(parsed.feature ? { feature: parsed.feature } : {}),
    ...(parsed.model ? { model: parsed.model } : {}),
    ...(parsed.usage ? { usage: parsed.usage } : {}),
  };

  const nestedKeys = [
    'result',
    'analysis',
    'prediction',
    'optimization',
    'recommendation',
    'classification',
    'digest',
    'data',
    'raw_response',
    'raw',
    'response',
    'ai_response',
    'AI Response',
  ];
  for (const key of nestedKeys) {
    if (parsed[key] !== undefined && parsed[key] !== null) {
      const nested = parseJsonLike(parsed[key]);
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        const normalizedNested = normalizeResult(nested);
        if (normalizedNested && typeof normalizedNested === 'object' && !Array.isArray(normalizedNested)) {
          return { ...normalizedNested, ...metadata };
        }
        return { ...nested, ...metadata };
      }
      if (['raw_response', 'raw', 'ai_response', 'AI Response'].includes(key) && typeof parsed[key] === 'string') {
        return { ...fallbackStructuredText(parsed[key]), ...metadata };
      }
    }
  }
  return parsed;
}

function AIResultDisplay({ result, data, loading, title }) {
  if (loading) {
    return (
      <div className="ai-result-container ai-loading">
        <div className="ai-thinking">
          <div className="ai-thinking-dots">
            <span /><span /><span />
          </div>
          <p>AI is analyzing...</p>
        </div>
      </div>
    );
  }

  const normalized = normalizeResult(result ?? data);

  if (!normalized) return null;

  return (
    <div style={{ marginTop: 16 }}>
      <JsonReport data={normalized} title={title || 'AI Analysis Result'} />
    </div>
  );
}

export default AIResultDisplay;
