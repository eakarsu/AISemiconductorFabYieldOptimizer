const { createCustomFeatureRoute } = require('./customFeatureRunner');

module.exports = createCustomFeatureRoute({
  featureName: 'Root Cause Analysis Automation',
  featureDescription: 'Produce a cause-chain, evidence review, containment plan, and owner actions for fab excursions.',
});
