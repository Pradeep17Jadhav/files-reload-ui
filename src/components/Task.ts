import { useEffect, useRef } from "react";
import { errorCode, isAbort, type ErrorCode } from "../lib/errors";

/** How something ended. */
export type Answer<T> = { value: T } | { error: ErrorCode };

interface TaskProps<T> {
  run(options: { signal: AbortSignal }): Promise<T>;
  /** Not called when it was ended early. */
  onAnswer(answer: Answer<T>): void;
}

/** Does something once when the component comes, and ends it when the component goes. Another `key` on the component starts it again. */
export function useTask<T>({ run, onAnswer }: TaskProps<T>): void {
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    run({ signal }).then(
      (value) => { if (!signal.aborted) answer.current({ value }); },
      (error: unknown) => { if (!signal.aborted && !isAbort(error)) answer.current({ error: errorCode(error) }); },
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** The same for something without a place on the page. It belongs in the `background` of a tool, with a `key` for each file. */
export function Task<T>(props: TaskProps<T>): null {
  useTask(props);
  return null;
}
