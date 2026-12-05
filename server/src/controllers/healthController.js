import { config } from '../config/env.js';
import { getDbStatus } from '../config/db.js';

export function getHealth(_req, res) {
  const database = getDbStatus();
  const healthy = database === 'connected';

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    status: healthy ? 'ok' : 'degraded',
    service: 'modern-interia-api',
    environment: config.nodeEnv,
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
