import React from 'react';
import CustomAiFeatureWorkbench from '../components/CustomAiFeatureWorkbench';

const presets = [
  { label: 'CMP Recipe', values: { input: 'Optimize a CMP polish recipe for LOT-2024-012. Current pressure is 4.0 psi, slurry flow is 200 ml/min, removal rate is 210.5 nm/min, and scratch count increased after pad change. Target: improve yield while holding dishing and erosion risk low.' } },
  { label: 'Poly Etch', values: { input: 'Recommend a safe recipe adjustment for Poly Etch on LAM-ETCH-001. RF power is trending high, etch-rate uniformity is marginal, and CD variation is limiting yield. Include risks, validation steps, and approval requirements.' } },
  { label: 'Executive Review', values: { input: 'Prepare an executive review for a proposed process recipe optimization. Audience: fab manager, process owner, and quality lead. Include expected yield impact, key risks, effort, approval gates, and next actions.' } },
];

export default function CfProcessRecipeOptimization() {
  return (
    <CustomAiFeatureWorkbench
      title="Process Recipe Optimization"
      endpoint="/cf-process-recipe-optimization"
      description="Generate controlled recipe optimization recommendations with risks, validation steps, and approval gates."
      presets={presets}
    />
  );
}
