import { AppError } from "../lib/errors";
import type { Handlers, Reply, Request } from "./serve";

export interface RunOptions {
  signal?: AbortSignal | undefined;
  onProgress?: ((value: number) => void) | undefined;
  transfer?: Transferable[] | undefined;
  /** Runs alone, for a file so large that two at once could use up the memory. */
  heavy?: boolean | undefined;
  /** When it is cancelled, it may still end by itself. For short jobs that leave something useful behind in the worker. */
  lenient?: boolean | undefined;
}

interface Job extends RunOptions {
  method: string;
  input: unknown;
  resolve(value: unknown): void;
  reject(error: unknown): void;
  slot?: Slot;
  stop(): void;
}

interface Slot {
  worker: Worker;
  job: Job | null;
  idle?: ReturnType<typeof setTimeout>;
}

const aborted = () => new DOMException("Cancelled", "AbortError");

/**
 * A queue in front of a few workers.
 *
 * Cancelling ends the worker, because nothing else can stop a WASM call half way, unless the job is `lenient`. A worker is also thrown away after
 * an unexpected error, when its memory can no longer be trusted, and after a while without work, which is the only
 * way to give the memory of a WASM engine back.
 */
export class WorkerPool<Jobs extends Handlers> {
  private slots: Slot[] = [];
  private queue: Job[] = [];
  private nextId = 1;

  constructor(
    private readonly create: () => Worker,
    private readonly size: () => number,
    private readonly idleMs = 30_000,
  ) {}

  run<Name extends keyof Jobs & string>(method: Name, input: Parameters<Jobs[Name]>[0], options: RunOptions = {}): Promise<Awaited<ReturnType<Jobs[Name]>>> {
    return new Promise((resolve, reject) => {
      const { signal } = options;
      if (signal?.aborted) return reject(aborted());
      const job: Job = {
        ...options,
        method,
        input,
        resolve: resolve as (value: unknown) => void,
        reject,
        stop: () => {
          if (job.slot && !job.lenient) this.discard(job.slot);
          else this.queue = this.queue.filter((other) => other !== job);
          reject(aborted());
          this.next();
        },
      };
      signal?.addEventListener("abort", job.stop, { once: true });
      this.queue.push(job);
      this.next();
    });
  }

  close(): void {
    for (const job of [...this.queue, ...this.slots.flatMap((slot) => slot.job ?? [])]) {
      job.signal?.removeEventListener("abort", job.stop);
      job.reject(aborted());
    }
    this.queue = [];
    for (const slot of [...this.slots]) this.discard(slot);
  }

  private next(): void {
    const job = this.queue[0];
    if (!job) return;
    const busy = this.slots.filter((slot) => slot.job);
    if (busy.some((slot) => slot.job!.heavy) || (job.heavy && busy.length > 0)) return;
    let slot = this.slots.find((candidate) => !candidate.job);
    if (!slot) {
      if (this.slots.length >= this.size()) return;
      slot = { worker: this.create(), job: null };
      this.slots.push(slot);
    }
    this.queue.shift();
    this.start(slot, job);
    this.next();
  }

  private start(slot: Slot, job: Job): void {
    clearTimeout(slot.idle);
    slot.job = job;
    job.slot = slot;
    const id = this.nextId++;
    const settle = (discard: boolean, finish: () => void) => {
      job.signal?.removeEventListener("abort", job.stop);
      slot.job = null;
      if (discard) this.discard(slot);
      else if (Number.isFinite(this.idleMs)) slot.idle = setTimeout(() => this.discard(slot), this.idleMs);
      finish();
      this.next();
    };
    slot.worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.id !== id) return;
      if ("progress" in data) job.onProgress?.(data.progress);
      else if ("error" in data) settle(!data.expected, () => job.reject(new AppError(data.error)));
      else settle(false, () => job.resolve(data.value));
    };
    slot.worker.onerror = (event) => {
      event.preventDefault();
      settle(true, () => job.reject(new AppError("internal")));
    };
    const request: Request = { id, method: job.method, input: job.input };
    try {
      slot.worker.postMessage(request, job.transfer ?? []);
    } catch {
      settle(true, () => job.reject(new AppError("memory")));
    }
  }

  private discard(slot: Slot): void {
    clearTimeout(slot.idle);
    slot.worker.terminate();
    this.slots = this.slots.filter((other) => other !== slot);
  }
}
