import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  FiActivity,
  FiAlertTriangle,
  FiBarChart2,
  FiBell,
  FiBookOpen,
  FiBox,
  FiCheckSquare,
  FiCpu,
  FiDatabase,
  FiDownload,
  FiFileText,
  FiGrid,
  FiLayers,
  FiLink,
  FiLogOut,
  FiSearch,
  FiServer,
  FiShield,
  FiSliders,
  FiTool,
  FiTrendingUp,
  FiZap,
} from 'react-icons/fi';
import { toast } from 'react-toastify';

const navGroups = [
  {
    title: 'Teaching Platform',
    items: [
      { label: 'Yield Learning Center', path: '/yield-learning-center', icon: FiBookOpen },
    ],
  },
  {
    title: 'Command',
    items: [
      { label: 'Dashboard', path: '/', icon: FiGrid },
      { label: 'Yield Learning', path: '/yield-learning-center', icon: FiBookOpen },
      { label: 'Excursion War Room', path: '/war-room', icon: FiZap },
      { label: 'Production Readiness', path: '/production-readiness', icon: FiShield },
      { label: 'Observability', path: '/observability', icon: FiActivity },
    ],
  },
  {
    title: 'Production Controls',
    items: [
      { label: 'Audit Trail', path: '/audit-trail', icon: FiShield },
      { label: 'Notifications', path: '/notifications', icon: FiBell },
      { label: 'AI Job Queue', path: '/ai-jobs', icon: FiCpu },
      { label: 'Integrations', path: '/integrations', icon: FiLink },
      { label: 'Model Registry', path: '/model-registry', icon: FiDatabase },
      { label: 'Approvals', path: '/approvals', icon: FiCheckSquare },
      { label: 'RBAC Rules', path: '/role-permissions', icon: FiShield },
      { label: 'Evidence Exports', path: '/evidence-exports', icon: FiDownload },
    ],
  },
  {
    title: 'Fab Operations',
    items: [
      { label: 'Wafer Lots', path: '/wafer-lots', icon: FiBox },
      { label: 'Equipment Inventory', path: '/equipment-inventory', icon: FiServer },
      { label: 'Facilities', path: '/facilities', icon: FiLayers },
      { label: 'Reticle Pod Queue', path: '/reticle-pod-queue', icon: FiBox },
      { label: 'Maintenance', path: '/maintenance-schedules', icon: FiTool },
      { label: 'Shift Log Digest', path: '/shift-log-digest', icon: FiFileText },
    ],
  },
  {
    title: 'Yield Intelligence',
    items: [
      { label: 'Wafer Defects', path: '/wafer-defects', icon: FiCpu },
      { label: 'Process Parameters', path: '/process-parameters', icon: FiSliders },
      { label: 'Yield Predictions', path: '/yield-predictions', icon: FiTrendingUp },
      { label: 'Root Cause Analysis', path: '/root-cause-analysis', icon: FiSearch },
      { label: 'Equipment Matching', path: '/equipment-matching', icon: FiLink },
      { label: 'Defect Patterns', path: '/defect-patterns', icon: FiGrid },
      { label: 'SPC Alerts', path: '/spc-alerts', icon: FiAlertTriangle },
    ],
  },
  {
    title: 'Optimization',
    items: [
      { label: 'Process Recipes', path: '/process-recipes', icon: FiFileText },
      { label: 'Quality Metrics', path: '/quality-metrics', icon: FiBarChart2 },
      { label: 'Process Optimization', path: '/process-optimization', icon: FiSliders },
      { label: 'Defect Prediction', path: '/defect-prediction', icon: FiActivity },
      { label: 'Equipment Forecast', path: '/equipment-health-forecast', icon: FiServer },
      { label: 'Multi-Objective Optimize', path: '/multi-objective-optimize', icon: FiTrendingUp },
      { label: 'Fab Views', path: '/custom-views', icon: FiGrid },
    ],
  },
  {
    title: 'AI Gap Tools',
    items: [
      { label: 'Missing Features Hub', path: '/missing-features', icon: FiZap },
      { label: 'Yield Model AI', path: '/gap-no-yieldprediction-modeldriven', icon: FiTrendingUp },
      { label: 'RCA Automation', path: '/gap-no-rootcauseanalysis-ai-only-manual-records', icon: FiSearch },
      { label: 'Parameter Recs', path: '/gap-no-processoptimization-parameter-recs', icon: FiSliders },
      { label: 'Defect Rate ML', path: '/gap-no-defectprediction-ratetype-ml', icon: FiActivity },
      { label: 'Equipment Health AI', path: '/gap-no-equipmenthealthforecast', icon: FiServer },
      { label: 'Recipe AI', path: '/gap-no-reciperecommendation-ai', icon: FiFileText },
      { label: 'Realtime SPC', path: '/gap-no-realtime-spc-charting-records-only', icon: FiAlertTriangle },
      { label: 'SECS/GEM Integration', path: '/gap-no-integration-with-fab-equipment-secsgem', icon: FiLink },
      { label: 'Calibration Tracking', path: '/gap-no-equipment-calibration-tracking', icon: FiTool },
      { label: 'MES/ERP Integration', path: '/gap-no-meserp-integration', icon: FiLayers },
      { label: 'Notifications', path: '/gap-no-alertingnotifications-system', icon: FiAlertTriangle },
      { label: 'Audit/RBAC', path: '/gap-limited-auditrbac-for-sensitive-recipe-data', icon: FiShield },
    ],
  },
  {
    title: 'Custom AI Features',
    items: [
      { label: 'Yield by Parameters', path: '/cf-yield-prediction-by-process-parameters', icon: FiTrendingUp },
      { label: 'RCA Automation', path: '/cf-root-cause-analysis-automation', icon: FiSearch },
      { label: 'Recipe Optimization', path: '/cf-process-recipe-optimization', icon: FiFileText },
      { label: 'Predictive Maintenance', path: '/cf-equipment-predictive-maintenance', icon: FiTool },
      { label: 'Defect Recognition', path: '/cf-defect-pattern-recognition', icon: FiGrid },
      { label: 'Multi-Objective AI', path: '/cf-multiobjective-optimization', icon: FiBarChart2 },
    ],
  },
];

export default function SidebarLayout({ children }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    toast.info('Logged out');
    navigate('/login');
  }

  return (
    <div className="sidebar-shell">
      <aside className="app-sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon"><FiCpu size={22} /></div>
          <div>
            <strong>Fab Yield AI</strong>
            <span>Semiconductor Ops</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Application navigation">
          {navGroups.map((group) => (
            <section key={group.title} className="sidebar-group">
              <h3>{group.title}</h3>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </section>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span>Signed in</span>
            <strong>{user.username || user.email || 'Operator'}</strong>
          </div>
          <button type="button" className="sidebar-logout" onClick={handleLogout}>
            <FiLogOut size={15} />
            Logout
          </button>
        </div>
      </aside>

      <main className="sidebar-main">
        {children}
      </main>
    </div>
  );
}
