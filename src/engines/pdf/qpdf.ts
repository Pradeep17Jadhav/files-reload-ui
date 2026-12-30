import wasmUrl from "@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url";
import { bytesOf, pdfBlob } from "../../lib/blobs";
import { AppError } from "../../lib/errors";

interface Qpdf {
  callMain(args: string[]): number;
  FS: {
    writeFile(path: string, data: Uint8Array): void;
    readFile(path: string): Uint8Array<ArrayBuffer>;
    unlink(path: string): void;
  };
}
type CreateQpdf = (options: { locateFile(): string }) => Promise<Qpdf>;

function quietly<T>(messages: string[], action: () => T): T {
  const { log, error, warn } = console;
  console.log = console.error = console.warn = (...parts: unknown[]) => void messages.push(parts.join(" "));
  const restore = () => void Object.assign(console, { log, error, warn });
  let result: T;
  try {
    result = action();
  } catch (problem) {
    restore();
    throw problem;
  }
  if (result instanceof Promise) return result.finally(restore) as T;
  restore();
  return result;
}

const OUT = "/o.pdf";

/** qpdf with some files in its memory. It is a command line program, so it works through file names. */
export class QpdfSession {
  private constructor(private readonly qpdf: Qpdf, private readonly messages: string[]) {}

  /** The files are called `/i0.pdf`, `/i1.pdf` and so on. */
  static async open(inputs: readonly (Blob | Uint8Array)[]): Promise<QpdfSession> {
    const files = await Promise.all(inputs.map((input) => (input instanceof Blob ? bytesOf(input) : input)));
    const { default: create } = (await import("@neslinesli93/qpdf-wasm")) as unknown as { default: CreateQpdf };
    // It has no setting for where its messages go: it takes hold of the console once, while it starts, or at
    // times later. Both are caught, to learn what went wrong and because messages may name what is in a file.
    const messages: string[] = [];
    const qpdf = await quietly(messages, () => create({ locateFile: () => wasmUrl }));
    files.forEach((file, i) => qpdf.FS.writeFile(`/i${i}.pdf`, file));
    return new QpdfSession(qpdf, messages);
  }

  /** If the last command found something wrong in a file and worked around it. */
  get warned(): boolean {
    return this.messages.some((message) => message.includes("WARNING"));
  }

  /** Runs one command, and returns the file it wrote. */
  run(...args: string[]): Blob {
    this.messages.length = 0;
    const code = quietly(this.messages, () => this.qpdf.callMain(["--warning-exit-0", ...args, OUT]));
    if (code !== 0) {
      const said = this.messages.join("\n");
      if (/invalid password/i.test(said)) throw new AppError("wrong-password");
      if (/memory|bad_alloc/i.test(said)) throw new AppError("memory");
      throw new AppError("damaged");
    }
    const data = this.qpdf.FS.readFile(OUT);
    this.qpdf.FS.unlink(OUT);
    return pdfBlob(data);
  }
}

/** One command over some files, for jobs that need no more than that. */
export const runQpdf = async (inputs: readonly (Blob | Uint8Array)[], ...args: string[]): Promise<Blob> =>
  (await QpdfSession.open(inputs)).run(...args);
