/**
 * Snapshot history for reproducible step-forward / step-backward.
 * Stochastic or irreversible updates are never "reversed": stepping back restores
 * the exact saved state from the snapshot buffer.
 */
export class SnapshotHistory<T> {
  private states: T[] = [];
  private cursor = -1;
  constructor(private readonly capacity = 5000) {}

  reset(initial: T): void {
    this.states = [initial];
    this.cursor = 0;
  }
  get current(): T {
    return this.states[this.cursor];
  }
  get index(): number {
    return this.cursor;
  }
  get length(): number {
    return this.states.length;
  }
  canBack(): boolean {
    return this.cursor > 0;
  }
  /** Move forward: re-use a stored future state if we stepped back, else compute. */
  forward(compute: (s: T) => T): T {
    if (this.cursor < this.states.length - 1) {
      this.cursor++;
      return this.current;
    }
    const next = compute(this.current);
    this.states.push(next);
    if (this.states.length > this.capacity) this.states.shift();
    else this.cursor++;
    this.cursor = this.states.length - 1;
    return next;
  }
  back(): T {
    if (this.cursor > 0) this.cursor--;
    return this.current;
  }
  all(): T[] {
    return this.states.slice(0, this.cursor + 1);
  }
}
