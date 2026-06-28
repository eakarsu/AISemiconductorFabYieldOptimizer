import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { FiClipboard } from 'react-icons/fi';
import api from '../services/api';
import Navbar from '../components/Navbar';
import AIResultDisplay from '../components/AIResultDisplay';
import AIPresetButtons from '../components/AIPresetButtons';

function ShiftLogDigestPage() {
  const [shiftLabel, setShiftLabel] = useState('');
  const [rawLog, setRawLog] = useState('');
  const [context, setContext] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const presets = [
    {
      label: 'Day Shift Excursion',
      values: {
        shift_label: 'Day Shift A',
        context: '7nm ramp, lithography and etch hold monitoring.',
        raw_log_entries: '08:10 EUV focus offset warning on LOT-2024-001\n10:25 Gate bridge defects observed on inspection sample\n12:40 LAM-ETCH-001 endpoint delay noted\n15:20 Hold placed on affected lots pending RCA',
      },
    },
    {
      label: 'Night Shift PM',
      values: {
        shift_label: 'Night Shift B',
        context: 'Preventive maintenance window and restart readiness.',
        raw_log_entries: '19:15 AMAT-PVD-001 chamber clean completed\n21:30 Particle qualification passed after 5 seasoning wafers\n01:10 CMP slurry flow alarm acknowledged\n04:45 Production released with enhanced inspection sampling',
      },
    },
    {
      label: 'Yield Ramp',
      values: {
        shift_label: 'Weekend Ramp',
        context: 'High-priority customer lots and yield improvement actions.',
        raw_log_entries: '07:00 LOT-2024-011 started critical layer processing\n11:30 SPC Western Electric rule warning on chamber pressure\n14:00 Engineer adjusted recipe within qualified window\n18:00 Yield prediction updated after metrology results',
      },
    },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rawLog.trim()) {
      toast.error('raw_log_entries is required');
      return;
    }
    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await api.post('/shift-logs/digest', {
        shift_label: shiftLabel || undefined,
        raw_log_entries: rawLog,
        context: context || undefined,
      });
      setAiResult(res.data.digest || res.data);
      toast.success('Shift digest generated');
    } catch (err) {
      if (err.response?.status === 503) {
        toast.error('AI service unavailable: OpenRouter API key not configured (503).');
      } else {
        toast.error(err.response?.data?.error || 'Shift digest failed');
      }
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="page-header">
          <h1><FiClipboard /> Shift Log Digest</h1>
          <p>Summarize raw shift entries into a structured handoff: events, anomalies, follow-ups, KPIs.</p>
        </div>

        <div className="card">
          <AIPresetButtons
            presets={presets}
            onApply={(values) => {
              setShiftLabel(values.shift_label);
              setContext(values.context);
              setRawLog(values.raw_log_entries);
            }}
          />
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Shift label</label>
                <input className="form-control" value={shiftLabel} onChange={(e) => setShiftLabel(e.target.value)} placeholder="e.g. 2026-05-08 Day Shift A" />
              </div>
              <div className="form-group">
                <label>Context (optional)</label>
                <input className="form-control" value={context} onChange={(e) => setContext(e.target.value)} placeholder="e.g. ramping new node, tool X under PM" />
              </div>
            </div>

            <div className="form-group">
              <label>Raw log entries *</label>
              <textarea className="form-control" rows={12} value={rawLog} onChange={(e) => setRawLog(e.target.value)} placeholder={'Paste raw shift log entries here. One per line works fine.'} />
            </div>

            <button type="submit" className="btn btn-primary" disabled={aiLoading}>
              {aiLoading ? 'Summarizing...' : 'Generate Shift Digest'}
            </button>
          </form>
        </div>

        {(aiLoading || aiResult) && (
          <div style={{ marginTop: 16 }}>
            <AIResultDisplay data={aiResult} loading={aiLoading} />
          </div>
        )}
      </div>
    </div>
  );
}

export default ShiftLogDigestPage;
