const { insertAuditEvent } = require('../utils/auditHash');

function actorName(req) {
  return req.user?.username || req.user?.email || `user-${req.user?.id || 'unknown'}`;
}

function auditLogger(req, res, next) {
  const shouldAudit = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
    && !req.originalUrl.includes('/api/production-modules')
    && !req.originalUrl.includes('/api/auth');

  if (!shouldAudit) return next();

  const startedAt = Date.now();
  res.on('finish', () => {
    if (res.statusCode >= 500) return;
    const severity = req.method === 'DELETE' ? 'high' : res.statusCode >= 400 ? 'medium' : 'info';
    const summary = `${req.method} ${req.originalUrl} completed with ${res.statusCode}`;
    insertAuditEvent({
      eventType: `api_${req.method.toLowerCase()}`,
      entityType: 'api_request',
      entityRef: req.originalUrl,
      actor: actorName(req),
      severity,
      summary,
      beforeState: { method: req.method, path: req.originalUrl },
      afterState: { statusCode: res.statusCode, duration_ms: Date.now() - startedAt },
    }).catch((err) => console.error('Audit logger failed:', err.message));
  });

  return next();
}

module.exports = auditLogger;
