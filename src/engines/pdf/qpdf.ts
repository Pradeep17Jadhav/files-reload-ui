import wasmUrl from "@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url";
import { AppError } from "../../lib/errors";

interface Qpdf {
  callMain(args: string[]): number;
  FS: {
    writeFile(path: string, data: Uint8Array): void;
    readFile(path: string): Uint8Array<ArrayBuffer>;
    readdir(path: string): string[];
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

/** qpdf with some files in its memory. It is a command line program, so it works through file names. */
export class QpdfSession {
  private constructor(private readonly qpdf: Qpdf, private readonly messages: string[]) {}

  static async open(inputs: readonly Uint8Array[]): Promise<QpdfSession> {
    const { default: create } = (await import("@neslinesli93/qpdf-wasm")) as unknown as { default: CreateQpdf };
    // It has no setting for where its messages go: it takes hold of the console once, while it starts, or at
    // times later. Both are caught, to learn what went wrong and because messages may name what is in a file.
    const messages: string[] = [];
    const qpdf = await quietly(messages, () => create({ locateFile: () => wasmUrl }));
    inputs.forEach((input, i) => qpdf.FS.writeFile(`/i${i}.pdf`, input));
    return new QpdfSession(qpdf, messages);
  }

  /** Runs one command and returns the files it wrote, whose names must start with `/o`. */
  run(args: string[]): Uint8Array<ArrayBuffer>[] {
    this.messages.length = 0;
    const code = quietly(this.messages, () => this.qpdf.callMain(["--warning-exit-0", ...args]));
    if (code !== 0) {
      const said = this.messages.join("\n");
      if (/invalid password/i.test(said)) throw new AppError("wrong-password");
      if (/memory|bad_alloc/i.test(said)) throw new AppError("memory");
      throw new AppError("damaged");
    }
    const names = this.qpdf.FS.readdir("/").filter((name) => /^o.*\.pdf$/.test(name)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    return names.map((name) => {
      const data = this.qpdf.FS.readFile(`/${name}`);
      this.qpdf.FS.unlink(`/${name}`);
      return data;
    });
  }
}
