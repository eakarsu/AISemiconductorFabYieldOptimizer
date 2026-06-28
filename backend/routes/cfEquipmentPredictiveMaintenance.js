const { createCustomFeatureRoute } = require('./customFeatureRunner');

module.exports = createCustomFeatureRoute({
  featureName: 'Equipment Predictive Maintenance',
  featureDescription: 'Prioritize tool health actions using maintenance, SPC, and production-impact context.',
});
