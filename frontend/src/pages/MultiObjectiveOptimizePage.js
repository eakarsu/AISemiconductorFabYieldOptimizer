import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { FiTarget } from 'react-icons/fi';
import api from '../services/api';
import Navbar from '../components/Navbar';
import AIResultDisplay from '../components/AIResultDisplay';
import AIPresetButtons from '../components/AIPresetButtons';

const DEFAULT_OBJECTIVES = JSON.stringify([
  { name: 'yield', weight: 0.5, direction: 'maximize' },
  { name: 'throughput', weight: 0.3, direction: 'maximize' },
  { name: 'cost', weight: 0.2, direction: 'minimize' },
], null, 2);

function MultiObjectiveOptimizePage() {
  const [currentState, setCurrentState] = useState('{\n  "current_yield_pct": 91.2,\n  "throughput_wph": 120,\n  "unit_cost_usd": 850\n}');
  const [objectivesJson, setObjectivesJson] = useState(DEFAULT_OBJECTIVES);
  const [constraints, setConstraints] = useState('');
  const [candidateLevers, setCandidateLevers] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const presets = [
    {
      label: 'Yield First',
      values: {
        current_state: '{\n  "current_yield_pct": 89.8,\n  "throughput_wph": 118,\n  "unit_cost_usd": 875,\n  "defect_density": 0.42\n}',
        objectives: JSON.stringify([
          { name: 'yield', weight: 0.65, direction: 'maximize' },
          { name: 'quality', weight: 0.2, direction: 'maximize' },
          { name: 'cost', weight: 0.15, direction: 'minimize' },
        ], null, 2),
        constraints: 'Do not exceed qualified lithography exposure and etch RF power windows.',
        candidate_levers: 'exposure_dose, focus_offset, etch_time, chamber_pressure',
      },
    },
    {
      label: 'Throughput Balance',
      values: {
        current_state: '{\n  "current_yield_pct": 92.1,\n  "throughput_wph": 104,\n  "unit_cost_usd": 910,\n  "queue_time_hours": 18\n}',
        objectives: DEFAULT_OBJECTIVES,
        constraints: 'Improve throughput without increasing defect escape risk.',
        candidate_levers: 'track_bake_time, inspection_sampling, chamber_clean_interval',
      },
    },
    {
      label: 'Cost Reduction',
      values: {
        current_state: '{\n  "current_yield_pct": 91.5,\n  "throughput_wph": 122,\n  "unit_cost_usd": 940,\n  "tool_wear_index": 0.71\n}',
        objectives: JSON.stringify([
          { name: 'cost', weight: 0.45, direction: 'minimize' },
          { name: 'yield', weight: 0.4, direction: 'maximize' },
          { name: 'equipment_wear', weight: 0.15, direction: 'minimize' },
        ], null, 2),
        constraints: 'Do not relax final quality gates or SPC hold rules.',
        candidate_levers: 'slurry_flow_rate, pm_interval, inspection_sampling, recipe_runtime',
      },
    },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAiLoading(true);
    setAiResult(null);
    let parsedState;
    let parsedObjectives;
    try {
      parsedState = JSON.parse(currentState);
    } catch {
      toast.error('current_state must be valid JSON');
      setAiLoading(false);
      return;
    }
    try {
      parsedObjectives = JSON.parse(objectivesJson);
    } catch {
      toast.error('objectives must be valid JSON');
      setAiLoading(false);
      return;
    }
    try {
      const res = await api.post('/yield-predictions/multi-objective-optimize', {
        current_state: parsedState,
        objectives: parsedObjectives,
        constraints: constraints || undefined,
        candidate_levers: candidateLevers
          ? candidateLevers.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined,
      });
      setAiResult(res.data.optimization || res.data);
      toast.success('Multi-objective optimization complete');
    } catch (err) {
      if (err.response?.status === 503) {
        toast.error('AI service unavailable: OpenRouter API key not configured (503).');
      } else {
        toast.error(err.response?.data?.error || 'Multi-objective optimization failed');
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
          <h1><FiTarget /> Multi-Objective Optimization</h1>
          <p>Trade off yield, throughput, cost, and other objectives. Returns a Pareto frontier of options.</p>
        </div>

        <div className="card">
          <AIPresetButtons
            presets={presets}
            onApply={(values) => {
              setCurrentState(values.current_state);
              setObjectivesJson(values.objectives);
              setConstraints(values.constraints);
              setCandidateLevers(values.candidate_levers);
            }}
          />
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Current state (JSON)</label>
              <textarea className="form-control" rows={5} value={currentState} onChange={(e) => setCurrentState(e.target.value)} />
            </div>

            <div className="form-group">
              <label>Objectives (JSON array of {`{name, weight, direction}`})</label>
              <textarea className="form-control" rows={6} value={objectivesJson} onChange={(e) => setObjectivesJson(e.target.value)} />
            </div>

            <div className="form-group">
              <label>Constraints (optional, free text)</label>
              <textarea className="form-control" rows={3} value={constraints} onChange={(e) => setConstraints(e.target.value)} placeholder="e.g. exposure dose must remain within ±5% of recipe target" />
            </div>

            <div className="form-group">
              <label>Candidate levers (comma-separated)</label>
              <input className="form-control" value={candidateLevers} onChange={(e) => setCandidateLevers(e.target.value)} placeholder="exposure_dose, etch_time, post_bake_temp" />
            </div>

            <button type="submit" className="btn btn-primary" disabled={aiLoading}>
              {aiLoading ? 'Optimizing...' : 'Run Multi-Objective Optimization'}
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

export default MultiObjectiveOptimizePage;
