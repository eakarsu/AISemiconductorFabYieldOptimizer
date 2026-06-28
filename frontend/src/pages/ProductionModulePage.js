import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FiPlay, FiPlus, FiRefreshCw } from 'react-icons/fi';
import api from '../services/api';
import Navbar from '../components/Navbar';
import DetailModal from '../components/DetailModal';
import NewItemModal from '../components/NewItemModal';

const moduleConfigs = {
  'audit-trail': {
    title: 'Audit Trail',
    createLabel: 'New Audit Event',
    columns: ['event_type', 'entity_type', 'entity_ref', 'actor', 'severity', 'summary'],
    fields: [
      { key: 'event_type', label: 'Event Type', type: 'text', required: true },
      { key: 'entity_type', label: 'Entity Type', type: 'text' },
      { key: 'entity_ref', label: 'Entity Ref', type: 'text' },
      { key: 'actor', label: 'Actor', type: 'text' },
      { key: 'severity', label: 'Severity', type: 'select', options: ['info', 'medium', 'high', 'critical'] },
      { key: 'summary', label: 'Summary', type: 'textarea' },
      { key: 'before_state', label: 'Before State', type: 'textarea' },
      { key: 'after_state', label: 'After State', type: 'textarea' },
    ],
  },
  notifications: {
    title: 'Notifications',
    createLabel: 'New Notification',
    columns: ['channel', 'recipient', 'subject', 'priority', 'status', 'related_entity'],
    fields: [
      { key: 'channel', label: 'Channel', type: 'select', options: ['email', 'slack', 'sms', 'webhook'] },
      { key: 'recipient', label: 'Recipient', type: 'text' },
      { key: 'subject', label: 'Subject', type: 'text', required: true },
      { key: 'message', label: 'Message', type: 'textarea' },
      { key: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high', 'critical'] },
      { key: 'status', label: 'Status', type: 'select', options: ['queued', 'sent', 'failed', 'acknowledged'] },
      { key: 'related_entity', label: 'Related Entity', type: 'text' },
      { key: 'scheduled_at', label: 'Scheduled At', type: 'datetime-local' },
      { key: 'sent_at', label: 'Sent At', type: 'datetime-local' },
    ],
  },
  'ai-jobs': {
    title: 'AI Job Queue',
    createLabel: 'New AI Job',
    columns: ['job_type', 'entity_ref', 'status', 'priority', 'model', 'attempts'],
    fields: [
      { key: 'job_type', label: 'Job Type', type: 'text', required: true },
      { key: 'entity_ref', label: 'Entity Ref', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['queued', 'running', 'completed', 'failed', 'retrying'] },
      { key: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high', 'urgent'] },
      { key: 'model', label: 'Model', type: 'text' },
      { key: 'input_summary', label: 'Input Summary', type: 'textarea' },
      { key: 'result_summary', label: 'Result Summary', type: 'textarea' },
      { key: 'attempts', label: 'Attempts', type: 'number' },
      { key: 'last_error', label: 'Last Error', type: 'textarea' },
    ],
  },
  integrations: {
    title: 'Integration Connectors',
    createLabel: 'New Connector',
    columns: ['connector_name', 'connector_type', 'status', 'owner', 'health_score', 'next_sync_at'],
    fields: [
      { key: 'connector_name', label: 'Connector Name', type: 'text', required: true },
      { key: 'connector_type', label: 'Connector Type', type: 'select', options: ['MES', 'ERP', 'SECS/GEM', 'LIMS', 'CMMS', 'Data Lake', 'Notification', 'Identity'] },
      { key: 'endpoint_url', label: 'Endpoint URL', type: 'text' },
      { key: 'auth_mode', label: 'Auth Mode', type: 'select', options: ['api_key', 'oauth2', 'mutual_tls', 'service_account'] },
      { key: 'status', label: 'Status', type: 'select', options: ['healthy', 'degraded', 'configured', 'failed'] },
      { key: 'last_sync_at', label: 'Last Sync At', type: 'datetime-local' },
      { key: 'next_sync_at', label: 'Next Sync At', type: 'datetime-local' },
      { key: 'owner', label: 'Owner', type: 'text' },
      { key: 'health_score', label: 'Health Score', type: 'number' },
      { key: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  'model-registry': {
    title: 'Model Registry',
    createLabel: 'New Model',
    columns: ['model_name', 'use_case', 'provider', 'version', 'status', 'drift_status'],
    fields: [
      { key: 'model_name', label: 'Model Name', type: 'text', required: true },
      { key: 'use_case', label: 'Use Case', type: 'text' },
      { key: 'provider', label: 'Provider', type: 'text' },
      { key: 'version', label: 'Version', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['approved', 'candidate', 'monitoring', 'retired'] },
      { key: 'validation_score', label: 'Validation Score', type: 'number' },
      { key: 'drift_status', label: 'Drift Status', type: 'select', options: ['stable', 'watch', 'drifting', 'needs_retrain'] },
      { key: 'owner', label: 'Owner', type: 'text' },
      { key: 'approved_by', label: 'Approved By', type: 'text' },
      { key: 'approved_at', label: 'Approved At', type: 'datetime-local' },
      { key: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
  approvals: {
    title: 'Approval Queue',
    createLabel: 'New Approval',
    columns: ['request_type', 'entity_ref', 'requested_by', 'approver', 'status', 'risk_level'],
    fields: [
      { key: 'request_type', label: 'Request Type', type: 'select', options: ['recipe_change', 'model_release', 'lot_disposition', 'tool_return_to_service', 'connector_credential'] },
      { key: 'entity_ref', label: 'Entity Ref', type: 'text' },
      { key: 'requested_by', label: 'Requested By', type: 'text' },
      { key: 'approver', label: 'Approver', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['pending', 'approved', 'rejected', 'needs_info'] },
      { key: 'risk_level', label: 'Risk Level', type: 'select', options: ['low', 'medium', 'high', 'critical'] },
      { key: 'summary', label: 'Summary', type: 'textarea' },
      { key: 'decision_notes', label: 'Decision Notes', type: 'textarea' },
      { key: 'due_at', label: 'Due At', type: 'datetime-local' },
      { key: 'decided_at', label: 'Decided At', type: 'datetime-local' },
    ],
  },
  'role-permissions': {
    title: 'RBAC Rules',
    createLabel: 'New Permission',
    columns: ['role_name', 'module_key', 'permission_action', 'access_level', 'scope', 'status'],
    fields: [
      { key: 'role_name', label: 'Role Name', type: 'select', options: ['admin', 'manager', 'engineer', 'operator', 'quality', 'automation', 'viewer', 'ml_platform', 'maintenance'] },
      { key: 'module_key', label: 'Module Key', type: 'text', required: true },
      { key: 'permission_action', label: 'Permission Action', type: 'select', options: ['read', 'create', 'update', 'delete', 'approve', 'reject', 'run', 'retry', 'sync', 'manage'] },
      { key: 'access_level', label: 'Access Level', type: 'select', options: ['read', 'write', 'execute', 'full'] },
      { key: 'scope', label: 'Scope', type: 'select', options: ['global', 'facility', 'bay', 'technology_node'] },
      { key: 'status', label: 'Status', type: 'select', options: ['active', 'disabled', 'review'] },
      { key: 'notes', label: 'Notes', type: 'textarea' },
    ],
  },
};

function formatLabel(key) {
  return key.replace(/_/g, ' ').replace(/^./, (s) => s.toUpperCase());
}

function formatValue(value) {
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'number') return value.toLocaleString();
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return new Date(value).toLocaleString();
  }
  return value;
}

function statusClass(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

function ProductionModulePage({ moduleId }) {
  const config = moduleConfigs[moduleId];
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [actions, setActions] = useState([]);
  const [actionLoading, setActionLoading] = useState('');

  const fetchItems = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/production-modules/${moduleId}?page=${page}&limit=20`);
      setItems(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(`Failed to fetch ${config.title}`);
    } finally {
      setLoading(false);
    }
  }, [config.title, moduleId]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  useEffect(() => {
    api.get(`/production-modules/${moduleId}/actions`)
      .then((res) => setActions(res.data.actions || []))
      .catch(() => setActions([]));
  }, [moduleId]);

  const handleCreate = async (data) => {
    try {
      await api.post(`/production-modules/${moduleId}`, data);
      toast.success(`${config.title} record created`);
      setShowNew(false);
      fetchItems();
    } catch (err) {
      toast.error('Failed to create record');
    }
  };

  const handleUpdate = async (id, data) => {
    try {
      await api.put(`/production-modules/${moduleId}/${id}`, data);
      toast.success('Record updated');
      setSelected(null);
      fetchItems(pagination.page);
    } catch (err) {
      toast.error('Failed to update record');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/production-modules/${moduleId}/${id}`);
      toast.success('Record deleted');
      setSelected(null);
      fetchItems(pagination.page);
    } catch (err) {
      toast.error('Failed to delete record');
    }
  };

  const handleAction = async (action) => {
    if (!selected) return;
    setActionLoading(action.action);
    try {
      const res = await api.post(`/production-modules/${moduleId}/${selected.id}/action`, { action: action.action });
      const updated = res.data.data;
      toast.success(`${action.label} completed`);
      setSelected(updated);
      setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      fetchItems(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.error || `${action.label} failed`);
    } finally {
      setActionLoading('');
    }
  };

  if (!config) return null;

  return (
    <div className="page">
      <Navbar title={config.title} />
      <div className="page-content">
        <div className="page-toolbar">
          <h2>{config.title} <span style={{ color: '#64748b', fontSize: 14 }}>({pagination.total} total)</span></h2>
          <div className="toolbar-actions">
            <button className="btn btn-primary" onClick={() => setShowNew(true)}><FiPlus size={14} /> {config.createLabel}</button>
            <button className="btn btn-ghost" onClick={() => fetchItems(pagination.page)}><FiRefreshCw size={14} /></button>
          </div>
        </div>

        {loading ? (
          <div className="loading-container"><div className="spinner" /></div>
        ) : (
          <>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    {config.columns.map((column) => <th key={column}>{formatLabel(column)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr><td colSpan={config.columns.length} className="empty-row">No records found</td></tr>
                  ) : items.map((item) => (
                    <tr key={item.id} className="clickable-row" onClick={() => setSelected(item)}>
                      {config.columns.map((column) => {
                        const value = formatValue(item[column]);
                        const isStatus = ['status', 'severity', 'priority', 'risk_level', 'drift_status'].includes(column);
                        return (
                          <td key={column}>
                            {isStatus ? <span className={`status-dot status-${statusClass(value)}`}>{value}</span> : value}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.totalPages > 1 && (
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16 }}>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
                  <button key={page} onClick={() => fetchItems(page)} className={`btn ${page === pagination.page ? 'btn-primary' : 'btn-ghost'}`} style={{ minWidth: 36 }}>{page}</button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {selected && (
        <DetailModal
          item={selected}
          fields={config.fields}
          onClose={() => setSelected(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          title={`${config.title} Details`}
          extraActions={actions.map((action) => ({
            label: actionLoading === action.action ? 'Working...' : action.label,
            variant: action.variant,
            icon: <FiPlay size={14} />,
            disabled: Boolean(actionLoading),
            onClick: () => handleAction(action),
          }))}
        />
      )}
      {showNew && (
        <NewItemModal
          fields={config.fields}
          onClose={() => setShowNew(false)}
          onSubmit={handleCreate}
          title={config.createLabel}
        />
      )}
    </div>
  );
}

export default ProductionModulePage;
