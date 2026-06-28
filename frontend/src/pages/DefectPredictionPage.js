import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FiAlertTriangle } from 'react-icons/fi';
import api from '../services/api';
import Navbar from '../components/Navbar';
import AIResultDisplay from '../components/AIResultDisplay';
import AIPresetButtons from '../components/AIPresetButtons';

function DefectPredictionPage() {
  const [waferLotId, setWaferLotId] = useState('');
  const [recentTrendsContext, setRecentTrendsContext] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [waferLots, setWaferLots] = useState([]);

  useEffect(() => {
    api.get('/wafer-lots?limit=100')
      .then((res) => setWaferLots(res.data.data || res.data || []))
      .catch(() => setWaferLots([]));
  }, []);

  const lotOptions = waferLots.map((lot) => lot.lot_number || lot.wafer_lot_id).filter(Boolean);
  const presets = [
    { label: 'CMP Scratch Risk', values: { wafer_lot_id: lotOptions[0] || 'LOT-2024-001', context: 'Recent CMP pressure drift, pad conditioning variation, and scratch count increase on poly layer.' } },
    { label: 'Lithography Bridge Risk', values: { wafer_lot_id: lotOptions[1] || 'LOT-2024-002', context: 'Focus offset trend and gate bridge observations after EUV lithography step.' } },
    { label: 'Metal Contamination', values: { wafer_lot_id: lotOptions[2] || 'LOT-2024-011', context: 'Metal1 Cu contamination concern after PVD chamber maintenance and particle excursion.' } },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await api.post('/yield-predictions/defect-prediction', {
        wafer_lot_id: waferLotId,
        context: recentTrendsContext,
      });
      setAiResult(res.data.data || res.data);
      toast.success('Defect prediction complete');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Prediction failed');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="page-header">
          <h1><FiAlertTriangle /> Defect Prediction</h1>
          <p>Predicted defect class rates with mitigation per class.</p>
        </div>

        <div className="card">
          <AIPresetButtons
            presets={presets}
            onApply={(values) => {
              setWaferLotId(values.wafer_lot_id);
              setRecentTrendsContext(values.context);
            }}
          />
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Wafer Lot ID</label>
              <select className="form-control" value={waferLotId} onChange={e => setWaferLotId(e.target.value)}>
                <option value="">Select lot...</option>
                {lotOptions.map((lot) => <option key={lot} value={lot}>{lot}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Recent context (optional)</label>
              <textarea className="form-control" rows={4} value={recentTrendsContext} onChange={e => setRecentTrendsContext(e.target.value)} placeholder="e.g. tool drift on CMP-3 last week, recent recipe change in implant step" />
            </div>

            <button type="submit" className="btn btn-primary" disabled={aiLoading}>
              {aiLoading ? 'Predicting...' : 'Run Defect Prediction'}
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

export default DefectPredictionPage;
