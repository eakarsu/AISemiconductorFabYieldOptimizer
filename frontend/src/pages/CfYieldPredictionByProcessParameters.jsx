import React from 'react';
import CustomAiFeatureWorkbench from '../components/CustomAiFeatureWorkbench';

const presets = [
  { label: 'Logic Lot', values: { input: 'Predict yield risk for LOT-2024-001 using current process parameters: EUV focus nominal, defect density 0.18 defects/cm2, CVD temperature excursion recently cleared, and target yield 95%.' } },
  { label: 'Etch Drift', values: { input: 'Estimate yield impact from Poly Etch RF power trending +8W above centerline, etch-rate sawtooth behavior, CD uniformity 1.5 nm, and target yield 94%.' } },
  { label: 'Management Brief', values: { input: 'Summarize yield prediction by process parameters for operations leadership. Include likely yield range, top drivers, assumptions, missing data, and recommended next actions.' } },
];

export default function CfYieldPredictionByProcessParameters() {
  return (
    <CustomAiFeatureWorkbench
      title="Yield Prediction by Process Parameters"
      endpoint="/cf-yield-prediction-by-process-parameters"
      description="Estimate yield risk and drivers from process parameter, lot, tool, and metrology context."
      presets={presets}
    />
  );
}
