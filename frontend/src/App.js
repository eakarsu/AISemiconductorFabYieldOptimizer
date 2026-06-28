import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './pages/Dashboard';
import WaferDefectsPage from './pages/WaferDefectsPage';
import ProcessParametersPage from './pages/ProcessParametersPage';
import YieldPredictionsPage from './pages/YieldPredictionsPage';
import RootCauseAnalysisPage from './pages/RootCauseAnalysisPage';
import EquipmentMatchingPage from './pages/EquipmentMatchingPage';
import DefectPatternsPage from './pages/DefectPatternsPage';
import WaferLotsPage from './pages/WaferLotsPage';
import EquipmentInventoryPage from './pages/EquipmentInventoryPage';
import ProcessRecipesPage from './pages/ProcessRecipesPage';
import QualityMetricsPage from './pages/QualityMetricsPage';
import MaintenanceSchedulesPage from './pages/MaintenanceSchedulesPage';
import SpcAlertsPage from './pages/SpcAlertsPage';
import WarRoomPage from './pages/WarRoomPage';
import FacilitiesPage from './pages/FacilitiesPage';
import ProcessOptimizationPage from './pages/ProcessOptimizationPage';
import DefectPredictionPage from './pages/DefectPredictionPage';
import EquipmentHealthForecastPage from './pages/EquipmentHealthForecastPage';
import MultiObjectiveOptimizePage from './pages/MultiObjectiveOptimizePage';
import ShiftLogDigestPage from './pages/ShiftLogDigestPage';
import CustomViewsPage from './pages/CustomViewsPage';
import ReticlePodQueuePage from './pages/ReticlePodQueuePage';
import MissingFeaturesHub from './pages/MissingFeaturesHub';
import ProductionReadiness from './pages/ProductionReadiness';
import ProductionModulePage from './pages/ProductionModulePage';
import ObservabilityPage from './pages/ObservabilityPage';
import YieldLearningCenterPage from './pages/YieldLearningCenterPage';
import EvidenceExportPage from './pages/EvidenceExportPage';

// === Batch 07 Gaps & Frontend Mounts ===
import CfYieldPredictionByProcessParameters from './pages/CfYieldPredictionByProcessParameters';
import CfRootCauseAnalysisAutomation from './pages/CfRootCauseAnalysisAutomation';
import CfProcessRecipeOptimization from './pages/CfProcessRecipeOptimization';
import CfEquipmentPredictiveMaintenance from './pages/CfEquipmentPredictiveMaintenance';
import CfDefectPatternRecognition from './pages/CfDefectPatternRecognition';
import CfMultiobjectiveOptimization from './pages/CfMultiobjectiveOptimization';
import GapNoYieldpredictionModeldriven from './pages/GapNoYieldpredictionModeldriven';
import GapNoRootcauseanalysisAiOnlyManualRecords from './pages/GapNoRootcauseanalysisAiOnlyManualRecords';
import GapNoProcessoptimizationParameterRecs from './pages/GapNoProcessoptimizationParameterRecs';
import GapNoDefectpredictionRatetypeMl from './pages/GapNoDefectpredictionRatetypeMl';
import GapNoEquipmenthealthforecast from './pages/GapNoEquipmenthealthforecast';
import GapNoReciperecommendationAi from './pages/GapNoReciperecommendationAi';
import GapNoRealtimeSpcChartingRecordsOnly from './pages/GapNoRealtimeSpcChartingRecordsOnly';
import GapNoIntegrationWithFabEquipmentSecsgem from './pages/GapNoIntegrationWithFabEquipmentSecsgem';
import GapNoEquipmentCalibrationTracking from './pages/GapNoEquipmentCalibrationTracking';
import GapNoMeserpIntegration from './pages/GapNoMeserpIntegration';
import GapNoAlertingnotificationsSystem from './pages/GapNoAlertingnotificationsSystem';
import GapLimitedAuditrbacForSensitiveRecipeData from './pages/GapLimitedAuditrbacForSensitiveRecipeData';
import CodexCustomVizFeature from './pages/CodexCustomVizFeature';
import CodexOperationsFeature from './pages/CodexOperationsFeature';

// === End Batch 07 ===


function PrivateRoute({ children }) {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
}

function SidebarRoute({ children }) {
  return (
    <PrivateRoute>
      <SidebarLayout>{children}</SidebarLayout>
    </PrivateRoute>
  );
}

function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/codex/custom-viz" element={<CodexCustomVizFeature />} />
        <Route path="/codex/operations" element={<CodexOperationsFeature />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<SidebarRoute><Dashboard /></SidebarRoute>} />
        <Route path="/wafer-defects" element={<SidebarRoute><WaferDefectsPage /></SidebarRoute>} />
        <Route path="/process-parameters" element={<SidebarRoute><ProcessParametersPage /></SidebarRoute>} />
        <Route path="/yield-predictions" element={<SidebarRoute><YieldPredictionsPage /></SidebarRoute>} />
        <Route path="/root-cause-analysis" element={<SidebarRoute><RootCauseAnalysisPage /></SidebarRoute>} />
        <Route path="/equipment-matching" element={<SidebarRoute><EquipmentMatchingPage /></SidebarRoute>} />
        <Route path="/defect-patterns" element={<SidebarRoute><DefectPatternsPage /></SidebarRoute>} />
        <Route path="/wafer-lots" element={<SidebarRoute><WaferLotsPage /></SidebarRoute>} />
        <Route path="/equipment-inventory" element={<SidebarRoute><EquipmentInventoryPage /></SidebarRoute>} />
        <Route path="/process-recipes" element={<SidebarRoute><ProcessRecipesPage /></SidebarRoute>} />
        <Route path="/quality-metrics" element={<SidebarRoute><QualityMetricsPage /></SidebarRoute>} />
        <Route path="/maintenance-schedules" element={<SidebarRoute><MaintenanceSchedulesPage /></SidebarRoute>} />
        <Route path="/spc-alerts" element={<SidebarRoute><SpcAlertsPage /></SidebarRoute>} />
        <Route path="/war-room" element={<SidebarRoute><WarRoomPage /></SidebarRoute>} />
        <Route path="/facilities" element={<SidebarRoute><FacilitiesPage /></SidebarRoute>} />
        <Route path="/process-optimization" element={<SidebarRoute><ProcessOptimizationPage /></SidebarRoute>} />
        <Route path="/defect-prediction" element={<SidebarRoute><DefectPredictionPage /></SidebarRoute>} />
        <Route path="/equipment-health-forecast" element={<SidebarRoute><EquipmentHealthForecastPage /></SidebarRoute>} />
        <Route path="/multi-objective-optimize" element={<SidebarRoute><MultiObjectiveOptimizePage /></SidebarRoute>} />
        <Route path="/shift-log-digest" element={<SidebarRoute><ShiftLogDigestPage /></SidebarRoute>} />
        <Route path="/custom-views" element={<SidebarRoute><CustomViewsPage /></SidebarRoute>} />
        <Route path="/reticle-pod-queue" element={<SidebarRoute><ReticlePodQueuePage /></SidebarRoute>} />
        <Route path="/cf-yield-prediction-by-process-parameters" element={<SidebarRoute><CfYieldPredictionByProcessParameters /></SidebarRoute>} />
        <Route path="/cf-root-cause-analysis-automation" element={<SidebarRoute><CfRootCauseAnalysisAutomation /></SidebarRoute>} />
        <Route path="/cf-process-recipe-optimization" element={<SidebarRoute><CfProcessRecipeOptimization /></SidebarRoute>} />
        <Route path="/cf-equipment-predictive-maintenance" element={<SidebarRoute><CfEquipmentPredictiveMaintenance /></SidebarRoute>} />
        <Route path="/cf-defect-pattern-recognition" element={<SidebarRoute><CfDefectPatternRecognition /></SidebarRoute>} />
        <Route path="/cf-multiobjective-optimization" element={<SidebarRoute><CfMultiobjectiveOptimization /></SidebarRoute>} />
        <Route path="/gap-no-yieldprediction-modeldriven" element={<SidebarRoute><GapNoYieldpredictionModeldriven /></SidebarRoute>} />
        <Route path="/gap-no-rootcauseanalysis-ai-only-manual-records" element={<SidebarRoute><GapNoRootcauseanalysisAiOnlyManualRecords /></SidebarRoute>} />
        <Route path="/gap-no-processoptimization-parameter-recs" element={<SidebarRoute><GapNoProcessoptimizationParameterRecs /></SidebarRoute>} />
        <Route path="/gap-no-defectprediction-ratetype-ml" element={<SidebarRoute><GapNoDefectpredictionRatetypeMl /></SidebarRoute>} />
        <Route path="/gap-no-equipmenthealthforecast" element={<SidebarRoute><GapNoEquipmenthealthforecast /></SidebarRoute>} />
        <Route path="/gap-no-reciperecommendation-ai" element={<SidebarRoute><GapNoReciperecommendationAi /></SidebarRoute>} />
        <Route path="/gap-no-realtime-spc-charting-records-only" element={<SidebarRoute><GapNoRealtimeSpcChartingRecordsOnly /></SidebarRoute>} />
        <Route path="/gap-no-integration-with-fab-equipment-secsgem" element={<SidebarRoute><GapNoIntegrationWithFabEquipmentSecsgem /></SidebarRoute>} />
        <Route path="/gap-no-equipment-calibration-tracking" element={<SidebarRoute><GapNoEquipmentCalibrationTracking /></SidebarRoute>} />
        <Route path="/gap-no-meserp-integration" element={<SidebarRoute><GapNoMeserpIntegration /></SidebarRoute>} />
        <Route path="/gap-no-alertingnotifications-system" element={<SidebarRoute><GapNoAlertingnotificationsSystem /></SidebarRoute>} />
        <Route path="/gap-limited-auditrbac-for-sensitive-recipe-data" element={<SidebarRoute><GapLimitedAuditrbacForSensitiveRecipeData /></SidebarRoute>} />
        <Route path="/missing-features" element={<SidebarRoute><MissingFeaturesHub /></SidebarRoute>} />
        <Route path="/production-readiness" element={<SidebarRoute><ProductionReadiness /></SidebarRoute>} />
        <Route path="/observability" element={<SidebarRoute><ObservabilityPage /></SidebarRoute>} />
        <Route path="/yield-learning-center" element={<SidebarRoute><YieldLearningCenterPage /></SidebarRoute>} />
        <Route path="/evidence-exports" element={<SidebarRoute><EvidenceExportPage /></SidebarRoute>} />
        <Route path="/audit-trail" element={<SidebarRoute><ProductionModulePage moduleId="audit-trail" /></SidebarRoute>} />
        <Route path="/notifications" element={<SidebarRoute><ProductionModulePage moduleId="notifications" /></SidebarRoute>} />
        <Route path="/ai-jobs" element={<SidebarRoute><ProductionModulePage moduleId="ai-jobs" /></SidebarRoute>} />
        <Route path="/integrations" element={<SidebarRoute><ProductionModulePage moduleId="integrations" /></SidebarRoute>} />
        <Route path="/model-registry" element={<SidebarRoute><ProductionModulePage moduleId="model-registry" /></SidebarRoute>} />
        <Route path="/approvals" element={<SidebarRoute><ProductionModulePage moduleId="approvals" /></SidebarRoute>} />
        <Route path="/role-permissions" element={<SidebarRoute><ProductionModulePage moduleId="role-permissions" /></SidebarRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default App;
