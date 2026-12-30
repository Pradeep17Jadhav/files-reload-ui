import { errorCode, type ErrorCode } from "../lib/errors";

export interface JobContext {
  /** From 0 to 1. */
  progress(value: number): void;
}
export type Handlers = Record<string, (input: never, context: JobContext) => Promise<unknown>>;

export interface Request {
  id: number;
  method: string;
  input: unknown;
}
export type Reply =
  | { id: number; progress: number }
  | { id: number; value: unknown }
  | { id: number; error: ErrorCode; expected: boolean };

/** What a handler returns when some of it should move instead of being copied. */
export class Moved<T> {
  constructor(readonly value: T, readonly transfer: Transferable[]) {}
}

interface WorkerScope {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage(message: Reply, transfer?: Transferable[]): void;
}

export function serve(handlers: Handlers): void {
  const scope = self as unknown as WorkerScope;
  scope.onmessage = async ({ data }) => {
    const { id, method, input } = data;
    try {
      const handler = handlers[method]!;
      const result = await handler(input as never, {
        progress: (value) => scope.postMessage({ id, progress: value }),
      });
      if (result instanceof Moved) scope.postMessage({ id, value: result.value }, result.transfer);
      else scope.postMessage({ id, value: result });
    } catch (error) {
      const code = errorCode(error);
      // The real error helps while developing. A release never logs, since a message can name a file.
      if (import.meta.env.DEV) console.warn("worker", method, error);
      scope.postMessage({ id, error: code, expected: (error as Error)?.name === "AppError" });
    }
  };
}
