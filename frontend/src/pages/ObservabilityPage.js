import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FiActivity, FiAlertTriangle, FiCheckCircle, FiRefreshCw, FiShield } from 'react-icons/fi';
import api from '../services/api';
import Navbar from '../components/Navbar';

function statusClass(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

function MetricCard({ label, value, tone = 'blue', icon }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div>
        <div className="stat-value">{Number(value || 0).toLocaleString()}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function ObservabilityPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/observability/summary');
      setSummary(res.data);
    } catch (err) {
      toast.error('Failed to fetch observability summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSummary(); }, [fetchSummary]);

  const metrics = summary?.metrics || {};

  return (
    <div className="page">
      <Navbar title="Observability" />
      <div className="page-content">
        <div className="page-toolbar">
          <div>
            <h2>Production Observability</h2>
            <p>System health, AI job status, connector health, audit coverage, and recent production events.</p>
          </div>
          <div className="toolbar-actions">
            <button className="btn btn-ghost" onClick={fetchSummary}><FiRefreshCw size={14} /> Refresh</button>
          </div>
        </div>

        {loading ? (
          <div className="loading-container"><div className="spinner" /></div>
        ) : (
          <>
            <div className="observability-status">
              <span className={`status-dot status-${statusClass(summary.systemStatus)}`}>{summary.systemStatus}</span>
              <span>Generated {new Date(summary.generatedAt).toLocaleString()}</span>
            </div>

            <div className="stats-grid">
              <MetricCard label="Active SPC Alerts" value={metrics.activeAlerts} tone="rose" icon={<FiAlertTriangle />} />
              <MetricCard label="Queued AI Jobs" value={metrics.queuedJobs} tone="amber" icon={<FiActivity />} />
              <MetricCard label="Degraded Connectors" value={metrics.degradedConnectors} tone="rose" icon={<FiRefreshCw />} />
              <MetricCard label="Pending Approvals" value={metrics.pendingApprovals} tone="amber" icon={<FiShield />} />
              <MetricCard label="Audit Hash Coverage" value={metrics.auditHashCoveragePct} tone="emerald" icon={<FiCheckCircle />} />
              <MetricCard label="Tracked Tools" value={metrics.tools} tone="blue" icon={<FiActivity />} />
            </div>

            <div className="observability-grid">
              <section className="table-container">
                <div className="observability-section-title">Connector Health</div>
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Type</th><th>Status</th><th>Health</th><th>Last Sync</th></tr></thead>
                  <tbody>
                    {(summary.connectorHealth || []).map((item) => (
                      <tr key={item.connector_name}>
                        <td>{item.connector_name}</td>
                        <td>{item.connector_type}</td>
                        <td><span className={`status-dot status-${statusClass(item.status)}`}>{item.status}</span></td>
                        <td>{item.health_score ?? '-'}</td>
                        <td>{item.last_sync_at ? new Date(item.last_sync_at).toLocaleString() : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="table-container">
                <div className="observability-section-title">AI Job Status</div>
                <table className="data-table">
                  <thead><tr><th>Status</th><th>Count</th></tr></thead>
                  <tbody>
                    {(summary.aiJobStatus || []).map((item) => (
                      <tr key={item.status}>
                        <td><span className={`status-dot status-${statusClass(item.status)}`}>{item.status}</span></td>
                        <td>{item.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>

            <section className="table-container" style={{ marginTop: 18 }}>
              <div className="observability-section-title">Recent Audit Events</div>
              <table className="data-table">
                <thead><tr><th>Event</th><th>Entity</th><th>Actor</th><th>Severity</th><th>Summary</th><th>Created</th></tr></thead>
                <tbody>
                  {(summary.recentAudit || []).map((event) => (
                    <tr key={event.id}>
                      <td>{event.event_type}</td>
                      <td>{event.entity_type} {event.entity_ref}</td>
                      <td>{event.actor}</td>
                      <td><span className={`status-dot status-${statusClass(event.severity)}`}>{event.severity}</span></td>
                      <td>{event.summary}</td>
                      <td>{event.created_at ? new Date(event.created_at).toLocaleString() : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default ObservabilityPage;
