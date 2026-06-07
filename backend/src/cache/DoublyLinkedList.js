/**
 * Doubly Linked List node for LRU Cache
 */
class ListNode {
  constructor(key, value) {
    this.key = key;
    this.value = value;
    this.prev = null;
    this.next = null;
  }
}

/**
 * Doubly Linked List - maintains order for LRU eviction
 * Head = most recently used, Tail = least recently used
 */
class DoublyLinkedList {
  constructor() {
    this.head = null;
    this.tail = null;
    this.size = 0;
  }

  addToFront(node) {
    node.prev = null;
    node.next = this.head;
    if (this.head) {
      this.head.prev = node;
    }
    this.head = node;
    if (!this.tail) {
      this.tail = node;
    }
    this.size++;
  }

  removeNode(node) {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }
    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }
    node.prev = null;
    node.next = null;
    this.size--;
  }

  moveToFront(node) {
    if (this.head === node) return;
    this.removeNode(node);
    this.addToFront(node);
  }

  removeTail() {
    if (!this.tail) return null;
    const node = this.tail;
    this.removeNode(node);
    return node;
  }

  isEmpty() {
    return this.size === 0;
  }
}

module.exports = { ListNode, DoublyLinkedList };
