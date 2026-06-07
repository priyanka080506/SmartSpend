/**
 * LRU Cache unit tests - run with: node src/cache/LRUCache.test.js
 */
const LRUCache = require('./LRUCache');

function assert(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`);
  console.log(`PASS: ${message}`);
}

function runTests() {
  const cache = new LRUCache(3);

  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('c', 3);
  assert(cache.get('a') === 1, 'O(1) get existing key');
  assert(cache.get('d') === null, 'miss returns null');

  cache.set('d', 4);
  assert(cache.get('b') === null, 'LRU eviction removes least recently used');

  cache.set('e', 5);
  cache.get('a');
  cache.set('f', 6);
  assert(cache.get('c') === null, 'c evicted after a was accessed');

  assert(cache.delete('a') === true, 'O(1) delete');
  assert(cache.get('a') === null, 'deleted key returns null');

  const stats = cache.getStats();
  assert(stats.hits > 0 && stats.misses > 0, 'tracks hits and misses');
  assert(stats.evictions > 0, 'tracks evictions');

  console.log('\nAll LRU Cache tests passed!');
}

runTests();
