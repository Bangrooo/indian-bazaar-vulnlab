/** Controlled loopback-only service with fictional data for local previews. */
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3001;

app.disable('x-powered-by');

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'local-preview-service' });
});

app.get('/', (_req, res) => {
  res.json({
    service: 'local-preview-service',
    description: 'Fictional data for the local storefront preview workflow.',
    endpoints: ['/internal/status', '/internal/metrics', '/internal/record'],
  });
});

app.get('/internal/status', (_req, res) => {
  res.json({
    internal: true,
    service: 'billing-internal',
    uptimeSeconds: Math.round(process.uptime()),
    note: 'Fictional local service data.',
  });
});

app.get('/internal/metrics', (_req, res) => {
  res.json({
    internal: true,
    metrics: { requestsTotal: 1337, errorsTotal: 42, avgLatencyMs: 12 },
  });
});

app.get('/internal/record', (_req, res) => {
  res.json({ internal: true, record: 'DEMO_INTERNAL_RECORD' });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[local-preview-service] listening on 127.0.0.1:${PORT}`);
});
