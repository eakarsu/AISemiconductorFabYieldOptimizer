const { createCustomFeatureRoute } = require('./customFeatureRunner');

module.exports = createCustomFeatureRoute({
  featureName: 'Yield Prediction by Process Parameters',
  featureDescription: 'Estimate yield impact from process parameter, tool, recipe, and metrology context.',
});
