import React from 'react';
import CustomAiFeatureWorkbench from '../components/CustomAiFeatureWorkbench';

const presets = [
  { label: 'Yield vs Throughput', values: { input: 'Optimize a fab decision balancing yield, throughput, and risk. Current options: slow CMP for lower scratches, expedite etch chamber clean, or hold lots for lithography recalibration. Recommend best tradeoff.' } },
  { label: 'Cost vs Risk', values: { input: 'Choose between immediate tool maintenance, continued monitoring, or reduced recipe window. Objectives: minimize scrap risk, avoid unnecessary downtime, and preserve customer commit date.' } },
  { label: 'Executive Decision', values: { input: 'Prepare a multi-objective optimization decision memo for fab leadership. Include ranked options, tradeoffs, assumptions, approval gates, and measurable success criteria.' } },
];

export default function CfMultiobjectiveOptimization() {
  return (
    <CustomAiFeatureWorkbench
      title="Multi-Objective Optimization"
      endpoint="/cf-multiobjective-optimization"
      description="Balance yield, throughput, cost, cycle time, risk, and approval constraints for fab decisions."
      presets={presets}
    />
  );
}
