import React from 'react';
import { FiCpu, FiClock, FiCheckCircle, FiAlertTriangle, FiInfo } from 'react-icons/fi';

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

  const getSeverityClass = (val) => {
    if (!val) return '';
    const v = String(val).toLowerCase();
    if (['critical', 'high', 'fail', 'red', 'severe'].some((s) => v.includes(s))) return 'severity-critical';
    if (['warning', 'medium', 'amber', 'moderate'].some((s) => v.includes(s))) return 'severity-warning';
    if (['low', 'good', 'pass', 'green', 'normal'].some((s) => v.includes(s))) return 'severity-good';
    return 'severity-info';
  };

  const renderValue = (key, val) => {
    if (val === null || val === undefined) return <span className="ai-val">-</span>;
    if (typeof val === 'boolean') return <span className={`ai-badge ${val ? 'severity-good' : 'severity-critical'}`}>{val ? 'Yes' : 'No'}</span>;
    if (typeof val === 'number') {
      if (key.toLowerCase().includes('confidence') || key.toLowerCase().includes('score') || key.toLowerCase().includes('probability')) {
        const pct = val > 1 ? val : val * 100;
        return (
          <div className="ai-confidence">
            <div className="ai-confidence-bar">
              <div className="ai-confidence-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <span>{pct.toFixed(1)}%</span>
          </div>
        );
      }
      return <span className="ai-val ai-num">{val}</span>;
    }
    if (Array.isArray(val)) {
      return (
        <ul className="ai-list">
          {val.map((item, i) => (
            <li key={i}>
              {typeof item === 'object' ? (
                <div className="ai-nested">
                  {Object.entries(item).map(([k, v]) => (
                    <div key={k} className="ai-nested-item">
                      <span className="ai-nested-key">{formatKey(k)}:</span> {renderValue(k, v)}
                    </div>
                  ))}
                </div>
              ) : (
                <span className={getSeverityClass(item)}>{String(item)}</span>
              )}
            </li>
          ))}
        </ul>
      );
    }
    if (typeof val === 'object') {
      return (
        <div className="ai-nested-section">
          {Object.entries(val).map(([k, v]) => (
            <div key={k} className="ai-result-row">
              <span className="ai-result-label">{formatKey(k)}</span>
              {renderValue(k, v)}
            </div>
          ))}
        </div>
      );
    }
    const parsed = parseJsonLike(val);
    if (parsed !== val) return renderValue(key, parsed);
    return <span className={`ai-val ${getSeverityClass(val)}`}>{String(val)}</span>;
  };

  const formatKey = (key) => {
    return key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()).trim();
  };

  const displayData = typeof normalized === 'object' && !Array.isArray(normalized)
    ? normalized
    : { response: normalized };
  const hiddenKeys = ['__v', '_id', 'id', 'request_id', 'generation_id'];
  const topLevelEntries = Object.entries(displayData).filter(([k]) => !hiddenKeys.includes(k));

  return (
    <div className="ai-result-container ai-result-animate">
      <div className="ai-result-header">
        <div className="ai-result-title">
          <FiCpu size={20} />
          <h4>{title || 'AI Analysis Result'}</h4>
        </div>
        <div className="ai-result-meta">
          <span><FiClock size={12} /> {new Date().toLocaleString()}</span>
          <span><FiCheckCircle size={12} /> Analysis Complete</span>
        </div>
      </div>
      <div className="ai-result-body">
        {topLevelEntries.map(([key, val]) => (
          <div key={key} className="ai-result-section">
            <div className="ai-result-row">
              <span className="ai-result-label">
                {key.toLowerCase().includes('warning') || key.toLowerCase().includes('alert') ? <FiAlertTriangle size={14} /> : <FiInfo size={14} />}
                {formatKey(key)}
              </span>
              <div className="ai-result-value">{renderValue(key, val)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AIResultDisplay;
