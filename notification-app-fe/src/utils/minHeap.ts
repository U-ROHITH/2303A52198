/**
 * A small, generic binary Min-Heap.
 *
 * Used by the priority ranker to maintain the Top-K notifications in O(n log K)
 * over a stream, without re-sorting the full collection. The smallest element
 * by `compare` sits at the root so it can be evicted in O(log K) when a larger
 * candidate arrives.
 */
export class MinHeap<T> {
  private readonly items: T[] = [];

  /**
   * @param compare Returns a negative number when `a` should sit closer to the
   *   root than `b` (i.e. `a` is "smaller"). Mirrors Array.prototype.sort.
   */
  constructor(private readonly compare: (a: T, b: T) => number) {}

  get size(): number {
    return this.items.length;
  }

  peek(): T | undefined {
    return this.items[0];
  }

  push(value: T): void {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }

  pop(): T | undefined {
    const { items } = this;
    if (items.length === 0) return undefined;
    const root = items[0];
    const last = items.pop() as T;
    if (items.length > 0) {
      items[0] = last;
      this.siftDown(0);
    }
    return root;
  }

  /** Return all items as a plain array (heap order, not sorted). */
  toArray(): T[] {
    return [...this.items];
  }

  private siftUp(index: number): void {
    const { items, compare } = this;
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  private siftDown(index: number): void {
    const { items, compare } = this;
    const n = items.length;
    let i = index;
    for (;;) {
      const left = i * 2 + 1;
      const right = i * 2 + 2;
      let smallest = i;
      if (left < n && compare(items[left], items[smallest]) < 0) smallest = left;
      if (right < n && compare(items[right], items[smallest]) < 0)
        smallest = right;
      if (smallest === i) break;
      [items[i], items[smallest]] = [items[smallest], items[i]];
      i = smallest;
    }
  }
}
