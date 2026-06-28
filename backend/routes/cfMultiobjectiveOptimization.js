const { createCustomFeatureRoute } = require('./customFeatureRunner');

module.exports = createCustomFeatureRoute({
  featureName: 'Multi-Objective Optimization',
  featureDescription: 'Balance yield, throughput, cost, risk, and approval constraints for fab decisions.',
});
