const { createCustomFeatureRoute } = require('./customFeatureRunner');

module.exports = createCustomFeatureRoute({
  featureName: 'Defect Pattern Recognition',
  featureDescription: 'Interpret defect distributions, likely process origins, and inspection follow-up actions.',
});
