import React from 'react';
import CustomAiFeatureWorkbench from '../components/CustomAiFeatureWorkbench';

const presets = [
  { label: 'Contact Open', values: { input: 'Run RCA automation for LOT-2024-014. Failure mode: contact via not fully opened due to etch stop. Context: wet clean particle excursion, LAM etch gas-flow trend, and recent lithography focus offset.' } },
  { label: 'Overlay Shift', values: { input: 'Build a cause chain for overlay misalignment on gate layer. Include evidence, suspect tools, containment steps, and corrective/preventive actions.' } },
  { label: 'War Room Prep', values: { input: 'Prepare an RCA war-room brief for a critical yield excursion. Include cause chain, suspect tools, data gaps, owners, containment, and monitoring plan.' } },
];

export default function CfRootCauseAnalysisAutomation() {
  return (
    <CustomAiFeatureWorkbench
      title="Root Cause Analysis Automation"
      endpoint="/cf-root-cause-analysis-automation"
      description="Create cause-chain analysis, evidence review, containment, and owner actions for excursions."
      presets={presets}
    />
  );
}
