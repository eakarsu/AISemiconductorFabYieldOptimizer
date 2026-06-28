import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
  FiArchive,
  FiDatabase,
  FiDownload,
  FiFileText,
  FiPackage,
  FiRefreshCw,
} from 'react-icons/fi';
import api from '../services/api';
import Navbar from '../components/Navbar';

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function StatCard({ icon, label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-icon blue">{icon}</div>
      <div>
        <div className="stat-value">{Number(value || 0).toLocaleString()}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function EvidenceExportPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLot, setSelectedLot] = useState('');
  const [selectedDatasets, setSelectedDatasets] = useState([]);
  const [busy, setBusy] = useState('');

  const datasets = summary?.datasets || [];
  const lots = summary?.lots || [];
  const totalRows = useMemo(
    () => datasets.reduce((sum, dataset) => sum + Number(dataset.count || 0), 0),
    [datasets]
  );

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/evidence-exports/summary');
      setSummary(res.data);
      const nextDatasets = (res.data.datasets || []).map((dataset) => dataset.key);
      setSelectedDatasets(nextDatasets);
      if (!selectedLot && res.data.lots?.length) {
        setSelectedLot(res.data.lots[0].lot_number || String(res.data.lots[0].id));
      }
    } catch (err) {
      toast.error('Failed to load evidence exports');
    } finally {
      setLoading(false);
    }
  }, [selectedLot]);

  useEffect(() => { fetchSummary(); }, [fetchSummary]);

  function toggleDataset(key) {
    setSelectedDatasets((current) => (
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key]
    ));
  }

  async function downloadCsv(dataset) {
    setBusy(`csv-${dataset.key}`);
    try {
      const res = await api.get(`/evidence-exports/csv/${dataset.key}`, { responseType: 'blob' });
      saveBlob(res.data, `${dataset.key}.csv`);
      toast.success(`${dataset.label} CSV downloaded`);
    } catch (err) {
      toast.error('CSV export failed');
    } finally {
      setBusy('');
    }
  }

  async function downloadEvidencePackage() {
    if (!selectedLot) {
      toast.warning('Select a wafer lot first');
      return;
    }

    setBusy('package');
    try {
      const res = await api.get(`/evidence-exports/package/${encodeURIComponent(selectedLot)}`, { responseType: 'blob' });
      saveBlob(res.data, `lot-evidence-${selectedLot}.json`);
      toast.success('Evidence package downloaded');
    } catch (err) {
      toast.error('Evidence package export failed');
    } finally {
      setBusy('');
    }
  }

  async function createBackup() {
    if (selectedDatasets.length === 0) {
      toast.warning('Select at least one dataset');
      return;
    }

    setBusy('backup');
    try {
      const res = await api.post('/evidence-exports/backup', { datasets: selectedDatasets });
      const backupUrl = res.data.download_url;
      if (backupUrl) {
        const fileRes = await fetch(backupUrl);
        const blob = await fileRes.blob();
        saveBlob(blob, res.data.filename || 'fab-yield-backup.json');
      }
      toast.success('Backup package created');
      fetchSummary();
    } catch (err) {
      toast.error('Backup creation failed');
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="page">
      <Navbar title="Evidence & Export Center" />
      <div className="page-content">
        <div className="page-toolbar">
          <div>
            <h2>Evidence & Export Center</h2>
            <p>Download audit-ready lot evidence, CSV datasets, and JSON backup bundles for fab operations.</p>
          </div>
          <div className="toolbar-actions">
            <button className="btn btn-ghost" onClick={fetchSummary}><FiRefreshCw size={14} /> Refresh</button>
          </div>
        </div>

        {loading ? (
          <div className="loading-container"><div className="spinner" /></div>
        ) : (
          <>
            <div className="stats-grid">
              <StatCard icon={<FiDatabase />} label="Exportable Datasets" value={datasets.length} />
              <StatCard icon={<FiArchive />} label="Available Records" value={totalRows} />
              <StatCard icon={<FiPackage />} label="Wafer Lots" value={lots.length} />
            </div>

            <div className="export-center-grid">
              <section className="export-panel">
                <div className="export-panel-header">
                  <div>
                    <h3>Lot Evidence Package</h3>
                    <p>Build one JSON package with lot record, defects, yield predictions, metrics, RCA, AI results, SPC alerts, war room data, and audit events.</p>
                  </div>
                  <FiPackage size={22} />
                </div>
                <label className="export-field">
                  Wafer lot
                  <select value={selectedLot} onChange={(e) => setSelectedLot(e.target.value)}>
                    <option value="">Select wafer lot...</option>
                    {lots.map((lot) => {
                      const value = lot.lot_number || String(lot.id);
                      return (
                        <option key={lot.id} value={value}>
                          {value} - {lot.product_name || 'Product'} - {lot.status || 'status unknown'}
                        </option>
                      );
                    })}
                  </select>
                </label>
                <button className="btn btn-primary" onClick={downloadEvidencePackage} disabled={busy === 'package'}>
                  {busy === 'package' ? <span className="spinner-sm" /> : <FiDownload size={15} />}
                  Download Evidence Package
                </button>
              </section>

              <section className="export-panel">
                <div className="export-panel-header">
                  <div>
                    <h3>JSON Backup Bundle</h3>
                    <p>Select datasets and create a backup package stored under the app uploads folder.</p>
                  </div>
                  <FiArchive size={22} />
                </div>
                <div className="export-checkbox-grid">
                  {datasets.map((dataset) => (
                    <label key={dataset.key} className="export-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedDatasets.includes(dataset.key)}
                        onChange={() => toggleDataset(dataset.key)}
                      />
                      <span>
                        <strong>{dataset.label}</strong>
                        <small>{Number(dataset.count || 0).toLocaleString()} records</small>
                      </span>
                    </label>
                  ))}
                </div>
                <button className="btn btn-primary" onClick={createBackup} disabled={busy === 'backup'}>
                  {busy === 'backup' ? <span className="spinner-sm" /> : <FiDownload size={15} />}
                  Create Backup
                </button>
              </section>
            </div>

            <section className="export-panel">
              <div className="export-panel-header">
                <div>
                  <h3>Dataset CSV Exports</h3>
                  <p>Download individual datasets for analysis, review packets, or handoff to data teams.</p>
                </div>
                <FiFileText size={22} />
              </div>
              <div className="export-dataset-grid">
                {datasets.map((dataset) => (
                  <article key={dataset.key} className="export-dataset-card">
                    <div>
                      <h4>{dataset.label}</h4>
                      <p>{Number(dataset.count || 0).toLocaleString()} records</p>
                      <small>{dataset.columns.slice(0, 5).join(', ')}{dataset.columns.length > 5 ? '...' : ''}</small>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={() => downloadCsv(dataset)} disabled={busy === `csv-${dataset.key}`}>
                      {busy === `csv-${dataset.key}` ? <span className="spinner-sm" /> : <FiDownload size={14} />}
                      CSV
                    </button>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default EvidenceExportPage;
