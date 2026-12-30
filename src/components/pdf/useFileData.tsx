import { useEffect, useRef, useState, type ReactNode } from "react";
import { errorCode, isAbort, type ErrorCode } from "../../lib/errors";
import { T } from "../../text/en";
import { runPdf, type PdfResult } from "../../workers/clients";
import type { PdfEntry } from "../workspace/entries";

/** Jobs that only read, and need nothing but the file. */
type Reading = "form" | "details" | "words";
type Answer<Name extends Reading> = { value: PdfResult<Name> } | { error: ErrorCode };

/** Something to read out of the files, such as their form fields. */
export function useFileData<Name extends Reading>(job: Name) {
  const [answers, setAnswers] = useState<Record<string, Answer<Name>>>({});
  const answerOf = (entry: PdfEntry): Answer<Name> | undefined => answers[entry.work.id];
  return {
    /** `null` until it is known. */
    of: (entry: PdfEntry): PdfResult<Name> | null => {
      const answer = answerOf(entry);
      return answer && "value" in answer ? answer.value : null;
    },
    /** Why there is nothing to work with, in words, or `null`. */
    problem: (entry: PdfEntry): string | null => {
      const answer = answerOf(entry);
      return !answer ? T.files.waiting : "error" in answer ? T.errors[answer.error] : null;
    },
    /** Goes into the stage, which knows the active file. It shows nothing. */
    reader: (entry: PdfEntry): ReactNode => !answerOf(entry) && (
      <Reader key={entry.work.id} job={job} file={entry.work.file} onAnswer={(answer: Answer<Name>) => setAnswers((now) => ({ ...now, [entry.work.id]: answer }))} />
    ),
  };
}

function Reader<Name extends Reading>({ job, file, onAnswer }: { job: Name; file: Blob; onAnswer(answer: Answer<Name>): void }) {
  const send = useRef(onAnswer);
  send.current = onAnswer;
  useEffect(() => {
    const controller = new AbortController();
    runPdf<Reading>(job, { file }, { signal: controller.signal }).then(
      (value) => send.current({ value: value as PdfResult<Name> }),
      (error: unknown) => { if (!isAbort(error)) send.current({ error: errorCode(error) }); },
    );
    return () => controller.abort();
  }, [job, file]);
  return null;
}
