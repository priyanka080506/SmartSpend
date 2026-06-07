const { query } = require('../config/database');
const { getCacheManager } = require('../cache/CacheManager');

async function getUserStats(req, res, next) {
  try {
    const [userCount, expenseCount, incomeCount, totalVolume] = await Promise.all([
      query('SELECT COUNT(*) as count FROM users WHERE role = "user"'),
      query('SELECT COUNT(*) as count FROM expenses'),
      query('SELECT COUNT(*) as count FROM income'),
      query(
        `SELECT
          (SELECT COALESCE(SUM(amount), 0) FROM expenses) as total_expenses,
          (SELECT COALESCE(SUM(amount), 0) FROM income) as total_income`
      ),
    ]);

    const recentUsers = await query(
      'SELECT id, name, email, created_at FROM users WHERE role = "user" ORDER BY created_at DESC LIMIT 10'
    );

    res.json({
      success: true,
      data: {
        totalUsers: userCount[0].count,
        totalExpenses: expenseCount[0].count,
        totalIncomeRecords: incomeCount[0].count,
        platformVolume: {
          expenses: parseFloat(totalVolume[0].total_expenses),
          income: parseFloat(totalVolume[0].total_income),
        },
        recentUsers,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getSystemUsage(req, res, next) {
  try {
    const [dailyActivity, entityCounts] = await Promise.all([
      query(
        `SELECT DATE(created_at) as date, COUNT(*) as actions FROM activity_logs
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
         GROUP BY DATE(created_at) ORDER BY date`
      ),
      query(
        `SELECT
          (SELECT COUNT(*) FROM expenses WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as expenses_week,
          (SELECT COUNT(*) FROM income WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as income_week,
          (SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as new_users_week`
      ),
    ]);

    res.json({
      success: true,
      data: { dailyActivity, weeklyStats: entityCounts[0] },
    });
  } catch (err) {
    next(err);
  }
}

async function getCacheMetrics(req, res, next) {
  try {
    const cache = getCacheManager();
    const metrics = cache.getMetrics();

    const dbLogs = await query(
      `SELECT operation, COUNT(*) as count, AVG(response_time_ms) as avg_time
       FROM cache_logs WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
       GROUP BY operation`
    );

    res.json({
      success: true,
      data: {
        liveCache: metrics,
        databaseLogs: dbLogs,
        recentPerformance: cache.getRecentPerformance(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function compareCachePerformance(req, res, next) {
  try {
    const cache = getCacheManager();
    const userId = req.user.id;
    const testKey = `perf-test:${userId}:${Date.now()}`;

    const dbStart = process.hrtime.bigint();
    await query('SELECT COUNT(*) FROM expenses WHERE user_id = ?', [userId]);
    const dbTime = Number(process.hrtime.bigint() - dbStart) / 1e6;

    const testData = { test: true, timestamp: Date.now() };
    cache.set(testKey, testData);

    const cacheStart = process.hrtime.bigint();
    cache.get(testKey);
    const cacheTime = Number(process.hrtime.bigint() - cacheStart) / 1e6;

    cache.delete(testKey);

    res.json({
      success: true,
      data: {
        databaseResponseMs: parseFloat(dbTime.toFixed(3)),
        cacheResponseMs: parseFloat(cacheTime.toFixed(3)),
        speedupFactor: cacheTime > 0 ? parseFloat((dbTime / cacheTime).toFixed(2)) : 'N/A',
        improvementPercent: dbTime > 0 ? parseFloat(((1 - cacheTime / dbTime) * 100).toFixed(2)) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getUserStats, getSystemUsage, getCacheMetrics, compareCachePerformance };
