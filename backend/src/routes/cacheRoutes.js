const express = require('express');
const { getCacheManager } = require('../cache/CacheManager');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/metrics', authenticate, (req, res) => {
  const cache = getCacheManager();
  res.json({
    success: true,
    data: cache.getMetrics(),
  });
});

router.get('/performance', authenticate, (req, res) => {
  const cache = getCacheManager();
  res.json({
    success: true,
    data: cache.getRecentPerformance(),
  });
});

router.post('/invalidate', authenticate, (req, res) => {
  const cache = getCacheManager();
  const count = cache.invalidateUser(req.user.id);
  res.json({ success: true, message: `Invalidated ${count} cache entries` });
});

module.exports = router;
