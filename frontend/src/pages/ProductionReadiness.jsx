import React, { useMemo, useState } from 'react';
import { FiCheckCircle, FiRefreshCw, FiShield, FiTarget } from 'react-icons/fi';
import Navbar from '../components/Navbar';
import DetailModal from '../components/DetailModal';

const features = [
  'Yield Prediction Model',
  'Root Cause Analysis AI',
  'Process Recipe Optimization',
  'Defect Rate Prediction',
  'Equipment Health Forecast',
  'Recipe Recommendation AI',
  'Real-Time SPC Charting',
  'SECS/GEM Connector',
  'Equipment Calibration Tracking',
  'MES ERP Integration',
  'Alerting Notifications',
  'Sensitive Recipe RBAC',
  'Reticle Pod Queue',
  'Shift Log Digest',
  'War Room Readiness',
];

const readinessNames = [
  'Enterprise identity access',
  'Connector operations center',
  'Audit export center',
  'Notification delivery ledger',
  'Observability runbook',
  'Release test harness',
  'Production gap workspace',
  'Credential readiness',
  'Role mapping',
  'Webhook retry queue',
  'Data retention control',
  'Evidence packet export',
  'Browser smoke check',
  'API health check',
  'Launch approval gate',
];

const fields = [
  { key: 'name', label: 'Name', type: 'text' },
  { key: 'feature', label: 'Feature', type: 'select', options: features },
  { key: 'status', label: 'Status', type: 'select', options: ['Blocked', 'Needs setup', 'Queued', 'Done'] },
  { key: 'owner', label: 'Owner', type: 'text' },
  { key: 'evidence', label: 'Evidence', type: 'textarea' },
  { key: 'nextAction', label: 'Next Action', type: 'textarea' },
  { key: 'control', label: 'Control', type: 'text' },
  { key: 'risk', label: 'Risk', type: 'select', options: ['Critical', 'High', 'Medium', 'Low'] },
];

function createRows() {
  return readinessNames.map((name, index) => ({
    id: `ready-${index + 1}`,
    name,
    feature: features[index % features.length],
    status: index % 7 === 0 ? 'Blocked' : index % 5 === 0 ? 'Needs setup' : index % 3 === 0 ? 'Queued' : 'Done',
    owner: index % 4 === 0 ? 'Platform Lead' : index % 3 === 0 ? 'Fab Ops Lead' : 'Operations Lead',
    evidence: `AI Semiconductor Fab Yield Optimizer readiness evidence ${index + 1}`,
    nextAction: index % 7 === 0 ? 'Add credentials or approval owner' : 'Keep evidence current and monitor exceptions',
    control: ['Access', 'Integration', 'Audit', 'Notification', 'Runbook'][index % 5],
    risk: ['Critical', 'High', 'Medium', 'Low'][index % 4],
  }));
}

function ProductionReadiness() {
  const [items, setItems] = useState(createRows);
  const [selectedFeature, setSelectedFeature] = useState('All');
  const [selected, setSelected] = useState(null);

  const rows = useMemo(() => (
    selectedFeature === 'All'
      ? items
      : items.filter((item) => item.feature === selectedFeature)
  ), [items, selectedFeature]);

  const summary = useMemo(() => ({
    total: items.length,
    blocked: items.filter((item) => item.status === 'Blocked').length,
    queued: items.filter((item) => item.status === 'Queued' || item.status === 'Needs setup').length,
    done: items.filter((item) => item.status === 'Done').length,
  }), [items]);

  const handleUpdate = async (id, data) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...data } : item)));
    setSelected(null);
  };

  const handleDelete = async (id) => {
    setItems((current) => current.filter((item) => item.id !== id));
    setSelected(null);
  };

  const resetRows = () => {
    setItems(createRows());
    setSelectedFeature('All');
    setSelected(null);
  };

  return (
    <div className="page">
      <Navbar title="Production Readiness" />
      <div className="page-content">
        <div className="page-toolbar">
          <div>
            <h2>Production Readiness</h2>
            <p>Production controls, owners, evidence, and launch blockers for the semiconductor fab optimizer.</p>
          </div>
          <div className="toolbar-actions">
            <button className="btn btn-ghost" onClick={resetRows}>
              <FiRefreshCw size={14} /> Reset
            </button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><FiTarget /></div>
            <div>
              <div className="stat-value">{summary.total}</div>
              <div className="stat-label">Readiness Items</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon rose"><FiShield /></div>
            <div>
              <div className="stat-value">{summary.blocked}</div>
              <div className="stat-label">Blocked</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber"><FiRefreshCw /></div>
            <div>
              <div className="stat-value">{summary.queued}</div>
              <div className="stat-label">Queued / Setup</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon emerald"><FiCheckCircle /></div>
            <div>
              <div className="stat-value">{summary.done}</div>
              <div className="stat-label">Done</div>
            </div>
          </div>
        </div>

        <div className="ai-panel">
          <h3>Feature Scope</h3>
          <div className="ai-preset-buttons">
            {['All', ...features].map((feature) => (
              <button
                key={feature}
                className={`ai-preset-button ${selectedFeature === feature ? 'active' : ''}`}
                onClick={() => setSelectedFeature(feature)}
              >
                {feature}
              </button>
            ))}
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Feature</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Risk</th>
                <th>Next Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="empty-row">No readiness items found</td></tr>
              ) : rows.map((row) => (
                <tr key={row.id} className="clickable-row" onClick={() => setSelected(row)}>
                  <td>{row.name}</td>
                  <td>{row.feature}</td>
                  <td><span className={`status-dot status-${row.status.toLowerCase().replace(/\s+/g, '_')}`}>{row.status}</span></td>
                  <td>{row.owner}</td>
                  <td><span className="badge badge-info">{row.risk}</span></td>
                  <td>{row.nextAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <DetailModal
          item={selected}
          fields={fields}
          onClose={() => setSelected(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          title="Production Readiness Details"
        />
      )}
    </div>
  );
}

export default ProductionReadiness;
