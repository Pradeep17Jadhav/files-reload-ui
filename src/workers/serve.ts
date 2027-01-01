import { errorCode, type ErrorCode } from "../lib/errors";

export interface JobContext {
  /** From 0 to 1. */
  progress(value: number): void;
  /** Moves these into the page with the answer instead of copying them. The worker must be done with them. */
  transfer(items: Transferable[]): void;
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

interface WorkerScope {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage(message: Reply, transfer?: Transferable[]): void;
}

/** Answers a `WorkerPool`. Gives the handlers back for their types, which tell the page what it can ask for. */
export function serve<Jobs extends Handlers>(handlers: Jobs): Jobs {
  const scope = self as unknown as WorkerScope;
  scope.onmessage = async ({ data }) => {
    const { id, method, input } = data;
    try {
      const handler = handlers[method]!;
      let moved: Transferable[] = [];
      const value = await handler(input as never, { progress: (portion) => scope.postMessage({ id, progress: portion }), transfer: (items) => { moved = items; } });
      scope.postMessage({ id, value }, moved);
    } catch (error) {
      const code = errorCode(error);
      // The real error helps while developing. A release never logs, since a message can name a file.
      if (import.meta.env.DEV) console.warn("worker", method, error);
      scope.postMessage({ id, error: code, expected: (error as Error)?.name === "AppError" });
    }
  };
  return handlers;
}
