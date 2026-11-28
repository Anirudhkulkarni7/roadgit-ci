const express = require('express');
const { RepairError } = require('./store');

function repairRoutes(store, { publish, evidence, assessmentBridge } = {}) {
  const router = express.Router();
  const inFlight = new Set();
  async function find(id) {
    const item = (await store.list()).find(item => String(item.id) === id);
    if (!item) throw new RepairError(404, 'Demo PR not found.');
    return item;
  }
  function resultFor(item) {
    const run = item.verificationRun;
    if (!run || !evidence?.loaded) return null;
    const result = evidence.getRun(run.runId);
    return result?.repair_pr_id === item.id && result.road_id === item.roadId ? result : null;
  }
  async function dispatch(item) {
    const run = item.verificationRun;
    if (!run || !publish) return item;
    if (inFlight.has(run.runId)) throw new RepairError(409, 'Verification publication is already in progress.');
    inFlight.add(run.runId);
    try {
      let publication = 'published';
      try { await publish(run); }
      catch { publication = 'publish_failed'; }
      return await store.setPublication(item.id, run.runId, publication);
    } finally {
      inFlight.delete(run.runId);
    }
  }
  router.get('/:id/verification', async (req, res) => {
    const item = await find(req.params.id);
    const run = item.verificationRun;
    const result = resultFor(item);
    let status = 'not_started';
    if (item.roadId !== 'RD-012') status = 'unsupported';
    else if (run) {
      if (result?.verification) status = result.verification.verification_result;
      else if (run.publication === 'publish_failed') status = 'publish_failed';
      else if (!evidence?.loaded) status = 'unavailable';
      else if (inFlight.has(run.runId)) status = 'publishing';
      else if (run.publication === 'queued') status = 'queued';
      else if (Date.now() - Date.parse(run.startedAt) >= 60000) status = 'awaiting_retry';
      else status = 'running';
    }
    res.json({ status, run: run ?? null, evidence: result, kafka: assessmentBridge?.status() ?? null });
  });
  router.post('/:id/verification/retry', async (req, res) => {
    const item = await find(req.params.id);
    const run = item.verificationRun;
    if (!publish || !run || resultFor(item)?.verification ||
        (run.publication === 'published' && Date.now() - Date.parse(run.startedAt) < 60000)) {
      throw new RepairError(409, 'This verification is not eligible for retry.');
    }
    if (!evidence?.loaded) throw new RepairError(503, 'Evidence snapshot is unavailable.');
    res.json(await dispatch(item));
  });
  router.get('/', async (_req, res) => res.json(await store.list()));
  router.get('/:id', async (req, res) => {
    const item = (await store.list()).find(item => String(item.id) === req.params.id);
    if (!item) throw new RepairError(404, 'Demo PR not found.');
    res.json(item);
  });
  router.post('/', express.json({ limit: '16kb' }), async (req, res) => {
    const item = await store.create(req.body);
    res.location('/api/repair-prs/' + item.id).status(201).json(item);
  });
  for (const [action, status] of [['approve', 'Approved'], ['complete', 'Completed']]) {
    router.post('/:id/' + action, express.json({ limit: '16kb' }), async (req, res) => {
      const trigger = action === 'complete' && Boolean(publish);
      if (trigger && req.body !== undefined && (!req.body || typeof req.body !== 'object' ||
          Array.isArray(req.body) || Object.keys(req.body).some(key => key !== 'profile') ||
          (Object.hasOwn(req.body, 'profile') && !['improved', 'unimproved', 'low_baseline'].includes(req.body.profile)))) {
        throw new RepairError(400, 'Choose a supported synthetic verification profile.');
      }
      const item = await store.transition(Number(req.params.id), status, {
        trigger, profile: trigger ? req.body?.profile : undefined,
      });
      res.json(await dispatch(item));
    });
  }
  router.use((error, _req, res, _next) => {
    if (error instanceof RepairError) return res.status(error.status).json({ error: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON proposal.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Proposal is too large.' });
    return res.status(503).json({ error: 'Demo PR storage is unavailable.' });
  });
  return router;
}

module.exports = { repairRoutes };
