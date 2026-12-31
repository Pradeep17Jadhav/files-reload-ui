import { useState, type ReactNode } from "react";
import { Alert } from "uireload/components/alert";
import { isAbort } from "../lib/errors";
import { T } from "../text/en";
import { useRestart } from "./hooks";

interface Words {
  found(count: number): string;
  notFound: string;
}

/** A search that a button starts, such as one for faces, and words about how it went. */
export function useSearch({ found, notFound }: Words) {
  const [state, setState] = useState<"busy" | "failed" | { count: number } | null>(null);
  const restart = useRestart();
  const message: ReactNode = state === "failed" ? <Alert size="sm" tone="danger">{T.errors.internal}</Alert>
    : state && state !== "busy" ? <Alert size="sm" tone={state.count ? "success" : "warning"}>{state.count ? found(state.count) : notFound}</Alert>
    : null;
  return {
    busy: state === "busy",
    message,
    /** Takes the message away, since it was about something else. */
    clear: () => setState(null),
    /** Ends the search before. `find` says how much it found. */
    start: async (find: (options: { signal: AbortSignal }) => Promise<number>): Promise<void> => {
      setState("busy");
      try {
        const count = await find({ signal: restart() });
        setState({ count });
      } catch (error) {
        if (!isAbort(error)) setState("failed");
      }
    },
  };
}
