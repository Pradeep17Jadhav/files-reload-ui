import { useRef, useState, type ClipboardEvent, type DragEvent, type ReactNode } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { FileUpload } from "uireload/components/file-upload";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { errorCode, type ErrorCode } from "../lib/errors";
import { useEarlyText } from "./hooks";
import { checkText, plainLines, readText } from "../lib/textFile";
import { T } from "../text/en";

const t = T.textField;

/** A text that a tool works on. */
export interface Side {
  text: string;
  /** Of the file that it came from. */
  name: string | null;
  /** Whether the lines of its file ended as on Windows. `null` for a text that was typed or pasted. */
  windows: boolean | null;
}
export const EMPTY: Side = { text: "", name: null, windows: null };

/** With more letters than this, a text field makes the page stand still. */
const EDITABLE = 300_000;

interface Props {
  label: string;
  side: Side;
  onSide(side: Side): void;
  /** For the second of two files that are dropped together. */
  onOther?(side: Side): void;
  /** Takes files of every kind, in the place of reading them as text. */
  onFile?(file: File): void;
  /** What is in the place of the field, such as the file that was taken. */
  children?: ReactNode;
  placeholder?: string;
}

/** A place to paste, type or drop a text. A very long one is not shown, since it could not be edited. */
export function TextSide({ label, side, onSide, onOther, onFile, children, placeholder = t.hint }: Props) {
  const [error, setError] = useState<ErrorCode | null>(null);
  /** The file that was asked for last. An earlier one can be read later, and must not win. */
  const latest = useRef<File | null>(null);
  const put = (next: Side) => {
    latest.current = null;
    try {
      checkText(next.text);
      onSide(next);
      setError(null);
    } catch (problem) {
      setError(errorCode(problem));
    }
  };
  const place = useRef<HTMLElement>(null);
  useEarlyText(place, (text) => put({ ...EMPTY, text: plainLines(text) }));
  const open = async (files: readonly File[]) => {
    const [file, second] = files;
    if (!file) return;
    setError(null);
    if (onFile) return onFile(file);
    latest.current = file;
    try {
      const [mine, other] = await Promise.all([file, second].map(async (each) => {
        if (!each) return null;
        const text = await readText(each);
        return { text: plainLines(text), name: each.name, windows: text.includes("\n") ? text.includes("\r\n") : null };
      }));
      if (latest.current !== file) return;
      onSide(mine!);
      if (other) onOther?.(other);
      setError(null);
    } catch (problem) {
      if (latest.current === file) setError(errorCode(problem));
    }
  };
  const paste = (event: ClipboardEvent<HTMLElement>) => {
    const pasted = event.clipboardData.getData("text/plain");
    if (pasted.length + side.text.length <= EDITABLE) return;
    // The field never gets to show it.
    event.preventDefault();
    const { selectionStart, selectionEnd } = event.target as HTMLTextAreaElement;
    put({ ...side, text: side.text.slice(0, selectionStart) + plainLines(pasted) + side.text.slice(selectionEnd) });
  };
  const drop = (event: DragEvent) => {
    // The button for files takes what is dropped on it by itself.
    if (!event.dataTransfer.files.length || event.defaultPrevented) return;
    event.preventDefault();
    void open([...event.dataTransfer.files]);
  };
  const long = side.text.length > EDITABLE;
  return (
    <section ref={place} className="text-side" aria-label={label} onDrop={drop} onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}>
      <header>
        <Text as="h2" size="md" weight="semibold">{label}</Text>
        {side.name && <span className="file-name" title={side.name}>{side.name}</span>}
        <FileUpload className="add-more" variant="button" size="sm" value={[]} showList={false} prompt={t.open} onFilesAdd={(files) => void open(files)} />
        <Button size="sm" variant="ghost" disabled={!side.text && !children} onClick={() => put(EMPTY)}>{t.clear}</Button>
      </header>
      {error && <Alert size="sm" tone="danger" dismissible onDismiss={() => setError(null)}>{T.errors[error]}</Alert>}
      {children ?? (long
        ? <p className="text-long">{t.long(side.text.length.toLocaleString("en"), side.text.split("\n").length.toLocaleString("en"))}</p>
        : (
          <Textbox multiline fullWidth variant="outline" className="text-field" aria-label={label} placeholder={placeholder} value={side.text} rows={12}
            spellCheck={false} autoCapitalize="off" autoCorrect="off" onPaste={paste} onValueChange={(text) => put({ ...side, text: plainLines(text) })} />
        ))}
    </section>
  );
}
