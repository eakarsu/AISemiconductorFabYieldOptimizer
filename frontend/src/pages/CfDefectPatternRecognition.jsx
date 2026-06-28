import React from 'react';
import CustomAiFeatureWorkbench from '../components/CustomAiFeatureWorkbench';

const presets = [
  { label: 'Edge Ring', values: { input: 'Analyze an edge-ring particle pattern on Poly Etch with 45 defects near wafer edge. Suspect chamber edge ring degradation. Return pattern interpretation, likely origin, and follow-up inspection plan.' } },
  { label: 'CMP Scratch', values: { input: 'Recognize a radial scratch pattern after CMP polish. Include likely mechanical causes, affected process controls, and recommended containment.' } },
  { label: 'Defect Review', values: { input: 'Prepare a defect-pattern recognition review for yield engineering. Include pattern class, likely process step, suspect tools, confidence, and next metrology actions.' } },
];

export default function CfDefectPatternRecognition() {
  return (
    <CustomAiFeatureWorkbench
      title="Defect Pattern Recognition"
      endpoint="/cf-defect-pattern-recognition"
      description="Interpret spatial and systematic defect patterns and translate them into actionable follow-up."
      presets={presets}
    />
  );
}
