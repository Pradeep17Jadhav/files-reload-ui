import type { ReactNode } from "react";
import { T } from "../../text/en";
import { runPdf, type PdfResult } from "../../workers/clients";
import { useFileState } from "../hooks";
import { Task, type Answer } from "../Task";
import type { PdfEntry } from "../workspace/entries";

/** Jobs that only read, and need nothing but the file. */
type Reading = "form" | "details" | "words";

/** Something to read out of the files, such as their form fields. */
export function useFileData<Name extends Reading>(job: Name) {
  const answers = useFileState<Answer<PdfResult<Name>> | null>(() => null);
  return {
    /** `null` until it is known. */
    of: (entry: PdfEntry): PdfResult<Name> | null => {
      const answer = answers.of(entry);
      return answer && "value" in answer ? answer.value : null;
    },
    /** Why there is nothing to work with, in words, or `null`. */
    problem: (entry: PdfEntry): string | null => {
      const answer = answers.of(entry);
      return !answer ? T.files.waiting : "error" in answer ? T.errors[answer.error] : null;
    },
    /** Reads each file once. It has to go into the `background` of the tool. */
    background: ({ ready }: { ready: readonly PdfEntry[] }): ReactNode => ready.map((entry) => !answers.of(entry) && (
      <Task key={entry.work.id} run={(options) => runPdf<Reading>(job, { file: entry.work.file }, options) as Promise<PdfResult<Name>>} onAnswer={(answer) => answers.set(entry, answer)} />
    )),
  };
}
