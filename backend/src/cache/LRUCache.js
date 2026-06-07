const { ListNode, DoublyLinkedList } = require('./DoublyLinkedList');

/**
 * LRU Cache - O(1) get, set, delete
 * HashMap for key lookup + Doubly Linked List for eviction order
 */
class LRUCache {
  constructor(capacity = 100) {
    if (capacity < 1) throw new Error('Capacity must be at least 1');
    this.capacity = capacity;
    this.map = new Map();
    this.list = new DoublyLinkedList();
    this.stats = { hits: 0, misses: 0, sets: 0, evictions: 0, deletes: 0 };
  }

  get(key) {
    if (!this.map.has(key)) {
      this.stats.misses++;
      return null;
    }
    const node = this.map.get(key);
    this.list.moveToFront(node);
    this.stats.hits++;
    return node.value;
  }

  set(key, value) {
    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.value = value;
      this.list.moveToFront(node);
      this.stats.sets++;
      return;
    }

    const node = new ListNode(key, value);
    this.map.set(key, node);
    this.list.addToFront(node);
    this.stats.sets++;

    if (this.map.size > this.capacity) {
      const evicted = this.list.removeTail();
      if (evicted) {
        this.map.delete(evicted.key);
        this.stats.evictions++;
      }
    }
  }

  delete(key) {
    if (!this.map.has(key)) return false;
    const node = this.map.get(key);
    this.list.removeNode(node);
    this.map.delete(key);
    this.stats.deletes++;
    return true;
  }

  has(key) {
    return this.map.has(key);
  }

  clear() {
    this.map.clear();
    this.list = new DoublyLinkedList();
  }

  getStats() {
    const total = this.stats.hits + this.stats.misses;
    return {
      ...this.stats,
      size: this.map.size,
      capacity: this.capacity,
      hitRate: total > 0 ? ((this.stats.hits / total) * 100).toFixed(2) + '%' : '0%',
    };
  }

  resetStats() {
    this.stats = { hits: 0, misses: 0, sets: 0, evictions: 0, deletes: 0 };
  }

  keys() {
    return Array.from(this.map.keys());
  }
}

module.exports = LRUCache;
