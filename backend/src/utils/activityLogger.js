const { query } = require('../config/database');

async function logActivity(userId, action, entityType = null, entityId = null, metadata = null, ip = null) {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, metadata, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, action, entityType, entityId, metadata ? JSON.stringify(metadata) : null, ip]
    );
  } catch (err) {
    console.error('Activity log failed:', err.message);
  }
}

async function logCacheOperation(cacheKey, operation, responseTimeMs, userId = null) {
  try {
    await query(
      `INSERT INTO cache_logs (cache_key, operation, response_time_ms, user_id) VALUES (?, ?, ?, ?)`,
      [cacheKey, operation, responseTimeMs, userId]
    );
  } catch (err) {
    console.error('Cache log failed:', err.message);
  }
}

module.exports = { logActivity, logCacheOperation };
