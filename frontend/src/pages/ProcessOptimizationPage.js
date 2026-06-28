import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FiCpu } from 'react-icons/fi';
import api from '../services/api';
import Navbar from '../components/Navbar';
import AIResultDisplay from '../components/AIResultDisplay';
import AIPresetButtons from '../components/AIPresetButtons';

function ProcessOptimizationPage() {
  const [waferLotId, setWaferLotId] = useState('');
  const [targetYield, setTargetYield] = useState(95);
  const [constraints, setConstraints] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [waferLots, setWaferLots] = useState([]);

  useEffect(() => {
    api.get('/wafer-lots?limit=100')
      .then((res) => setWaferLots(res.data.data || res.data || []))
      .catch(() => setWaferLots([]));
  }, []);

  const lotOptions = waferLots.map((lot) => lot.lot_number || lot.wafer_lot_id).filter(Boolean);
  const applyPreset = ({ wafer_lot_id, target_yield, constraints: nextConstraints }) => {
    setWaferLotId(wafer_lot_id);
    setTargetYield(target_yield);
    setConstraints(nextConstraints);
  };
  const presets = [
    { label: 'Lithography Recovery', values: { wafer_lot_id: lotOptions[0] || 'LOT-2024-001', target_yield: 96, constraints: 'Keep exposure dose within +/-5%; reduce overlay and focus-driven defects.' } },
    { label: 'CMP Uniformity', values: { wafer_lot_id: lotOptions[1] || 'LOT-2024-002', target_yield: 94.5, constraints: 'Optimize pressure and slurry without increasing scratch risk.' } },
    { label: 'Etch Profile', values: { wafer_lot_id: lotOptions[2] || 'LOT-2024-003', target_yield: 95, constraints: 'Improve CD control while holding RF power and gas limits within qualified process window.' } },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await api.post('/yield-predictions/process-optimization', {
        wafer_lot_id: waferLotId,
        target_yield: Number(targetYield),
        constraints,
      });
      setAiResult(res.data.data || res.data);
      toast.success('Optimization complete');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Optimization failed');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="page-header">
          <h1><FiCpu /> Process Optimization</h1>
          <p>Pareto-optimal parameter adjustments to hit a target yield.</p>
        </div>

        <div className="card">
          <AIPresetButtons presets={presets} onApply={applyPreset} />
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Wafer Lot ID</label>
                <select className="form-control" value={waferLotId} onChange={e => setWaferLotId(e.target.value)}>
                  <option value="">Select lot...</option>
                  {lotOptions.map((lot) => <option key={lot} value={lot}>{lot}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Target yield (%)</label>
                <input type="number" min="0" max="100" step="0.1" className="form-control" value={targetYield} onChange={e => setTargetYield(e.target.value)} />
              </div>
            </div>

            <div className="form-group">
              <label>Constraints (optional)</label>
              <textarea className="form-control" rows={3} value={constraints} onChange={e => setConstraints(e.target.value)} placeholder="e.g. lithography exposure must stay within ±5% of recipe X" />
            </div>

            <button type="submit" className="btn btn-primary" disabled={aiLoading}>
              {aiLoading ? 'Optimizing...' : 'Run Process Optimization'}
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

export default ProcessOptimizationPage;
