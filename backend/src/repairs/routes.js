const express = require('express');
const { RepairError } = require('./store');

function repairRoutes(store) {
  const router = express.Router();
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
    router.post('/:id/' + action, async (req, res) => res.json(await store.transition(Number(req.params.id), status)));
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
