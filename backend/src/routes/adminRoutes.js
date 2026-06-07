const express = require('express');
const {
  getUserStats,
  getSystemUsage,
  getCacheMetrics,
  compareCachePerformance,
} = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireAdmin);
router.get('/users/stats', getUserStats);
router.get('/system/usage', getSystemUsage);
router.get('/cache/metrics', getCacheMetrics);
router.get('/cache/compare', compareCachePerformance);

module.exports = router;
