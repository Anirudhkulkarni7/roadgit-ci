const express = require('express');
const cors = require('cors');
const { HISTORY_LIMIT } = require('./observations/store');
const { RepairStore } = require('./repairs/store');
const { repairRoutes } = require('./repairs/routes');

function createApp({ origin, store, stream, bridge, evidence, assessmentBridge, publish, repairs = new RepairStore() }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin }));
  app.use('/api/repair-prs', repairRoutes(repairs, { publish, evidence, assessmentBridge }));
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
  app.get(['/api/road-evidence', '/api/road-evidence/:roadId'], (req, res) => {
    const kafka = assessmentBridge.status();
    if (!evidence.loaded) return res.status(503).json({ kafka, error: 'Evidence snapshot is unavailable' });
    if (req.params.roadId === undefined) return res.json({ kafka, roads: evidence.all() });
    const road = evidence.get(req.params.roadId);
    if (!road) return res.status(404).json({ kafka, road_id: req.params.roadId, error: 'No stored evidence for this road' });
    return res.json({ kafka, road });
  });
  return app;
}

module.exports = { createApp };
