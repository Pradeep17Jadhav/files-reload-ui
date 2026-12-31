/** Remembers the things used last, as long as they are few and small. One that takes up a quarter of the room is not kept at all. */
export class Cache<T> {
  private readonly items = new Map<string, { value: T; bytes: number }>();
  private bytes = 0;

  constructor(private readonly most: number, private readonly room: number, private readonly onDrop: (value: T) => void = () => {}) {}

  get(key: string): T | undefined {
    const item = this.items.get(key);
    if (!item) return undefined;
    // The one used last goes to the end, and those at the start leave first.
    this.items.delete(key);
    this.items.set(key, item);
    return item.value;
  }

  /** Whether it was kept. */
  set(key: string, value: T, bytes: number): boolean {
    this.drop(key);
    if (bytes > this.room / 4) return false;
    this.items.set(key, { value, bytes });
    this.bytes += bytes;
    for (const oldest of this.items.keys()) {
      if (this.items.size <= this.most && this.bytes <= this.room) break;
      this.drop(oldest);
    }
    return true;
  }

  clear(): void {
    for (const key of [...this.items.keys()]) this.drop(key);
  }

  private drop(key: string): void {
    const item = this.items.get(key);
    if (!item) return;
    this.items.delete(key);
    this.bytes -= item.bytes;
    this.onDrop(item.value);
  }
}
