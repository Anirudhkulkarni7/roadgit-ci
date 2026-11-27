const express = require('express');
const cors = require('cors');
const { HISTORY_LIMIT } = require('./observations/store');

function createApp({ origin, store, stream, bridge }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin }));
  app.get('/health', (_req, res) => {
    const kafka = bridge.status();
    res.status(kafka.connected ? 200 : 503).json({ status: kafka.connected ? 'ok' : 'degraded', kafka });
  });
  app.get('/api/observations', (req, res) => {
    const limit = req.query.limit ?? '50';
    if (typeof limit !== 'string' || !/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > HISTORY_LIMIT) {
      return res.status(400).json({ error: 'limit must be an integer from 1 to ' + HISTORY_LIMIT });
    }
    res.json(store.observations(Number(limit)));
  });
  app.get('/api/vehicles', (_req, res) => res.json(store.vehicles()));
  app.get('/api/summary', (_req, res) => res.json({ ...store.summary(), kafka: bridge.status() }));
  app.get('/api/events', (_req, res) => stream.subscribe(res));
  return app;
}

module.exports = { createApp };
