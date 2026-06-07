const LRUCache = require('./LRUCache');

/**
 * Application-level cache manager with TTL and performance tracking
 */
class CacheManager {
  constructor(maxSize = 100, ttlMs = 300000) {
    this.cache = new LRUCache(maxSize);
    this.ttlMs = ttlMs;
    this.timestamps = new Map();
    this.performanceLog = [];
  }

  _isExpired(key) {
    const ts = this.timestamps.get(key);
    if (!ts) return true;
    return Date.now() - ts > this.ttlMs;
  }

  _touch(key) {
    this.timestamps.set(key, Date.now());
  }

  get(key) {
    if (this._isExpired(key)) {
      this.cache.delete(key);
      this.timestamps.delete(key);
      return { value: null, hit: false };
    }
    const value = this.cache.get(key);
    if (value === null) {
      return { value: null, hit: false };
    }
    return { value, hit: true };
  }

  set(key, value) {
    this.cache.set(key, value);
    this._touch(key);
  }

  delete(key) {
    this.cache.delete(key);
    this.timestamps.delete(key);
  }

  invalidatePattern(prefix) {
    const keys = this.cache.keys().filter((k) => k.startsWith(prefix));
    keys.forEach((k) => this.delete(k));
    return keys.length;
  }

  invalidateUser(userId) {
    return this.invalidatePattern(`user:${userId}:`);
  }

  async getOrFetch(key, fetchFn, options = {}) {
    const start = process.hrtime.bigint();
    const cached = this.get(key);

    if (cached.hit) {
      const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
      this._logPerformance(key, 'cache', elapsed);
      return { data: cached.value, source: 'cache', responseTimeMs: elapsed };
    }

    const dbStart = process.hrtime.bigint();
    const data = await fetchFn();
    const dbElapsed = Number(process.hrtime.bigint() - dbStart) / 1e6;

    if (data !== null && data !== undefined) {
      this.set(key, data);
    }

    this._logPerformance(key, 'database', dbElapsed);
    return { data, source: 'database', responseTimeMs: dbElapsed };
  }

  _logPerformance(key, source, responseTimeMs) {
    this.performanceLog.push({
      key,
      source,
      responseTimeMs: parseFloat(responseTimeMs.toFixed(3)),
      timestamp: new Date().toISOString(),
    });
    if (this.performanceLog.length > 500) {
      this.performanceLog = this.performanceLog.slice(-500);
    }
  }

  getMetrics() {
    const stats = this.cache.getStats();
    const recent = this.performanceLog.slice(-50);
    const cacheResponses = recent.filter((r) => r.source === 'cache');
    const dbResponses = recent.filter((r) => r.source === 'database');

    const avgCache =
      cacheResponses.length > 0
        ? cacheResponses.reduce((s, r) => s + r.responseTimeMs, 0) / cacheResponses.length
        : 0;
    const avgDb =
      dbResponses.length > 0
        ? dbResponses.reduce((s, r) => s + r.responseTimeMs, 0) / dbResponses.length
        : 0;

    return {
      ...stats,
      avgCacheResponseMs: parseFloat(avgCache.toFixed(3)),
      avgDatabaseResponseMs: parseFloat(avgDb.toFixed(3)),
      performanceImprovement:
        avgDb > 0 ? parseFloat(((1 - avgCache / avgDb) * 100).toFixed(2)) : 0,
      recentComparisons: recent.slice(-10),
    };
  }

  getRecentPerformance() {
    return this.performanceLog.slice(-20);
  }
}

let instance = null;

function getCacheManager() {
  if (!instance) {
    const maxSize = parseInt(process.env.CACHE_MAX_SIZE, 10) || 100;
    const ttlMs = parseInt(process.env.CACHE_TTL_MS, 10) || 300000;
    instance = new CacheManager(maxSize, ttlMs);
  }
  return instance;
}

module.exports = { CacheManager, getCacheManager };
