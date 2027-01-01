import { useMemo, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { CopyButton } from "uireload/components/copy-button";
import { Text } from "uireload/components/text";
import type { CodeLanguage } from "../engines/text/languages";
import { piecesOf, type Ranges } from "../engines/text/ranges";
import { download } from "../lib/download";
import { T } from "../text/en";
import { colorTexts } from "../workers/text";
import type { LongText } from "../workers/text.worker";
import { useMade } from "./hooks";

const t = T.textField;
/** So many lines are skipped together while they are out of view. */
const GROUP = 100;

interface SideProps {
  label: string;
  /** Beside the name, such as a mark that says that all is well. */
  note?: ReactNode;
  /** What the buttons are for. `null` while there is nothing. */
  text: LongText | null;
  /** What is saved. Without it, there is only a button to copy. */
  file?: { name: string; blob: Blob | undefined };
  children: ReactNode;
}

/** What came out of a text, beside the field it was typed in, with buttons to copy and save it. */
export function TextOutput({ label, note, text, file, children }: SideProps) {
  return (
    <section className="text-side" aria-label={label}>
      <header>
        <Text as="h2" size="md" weight="semibold">{label}</Text>
        {note && <span className="file-name">{note}</span>}
        {file && <Button size="sm" variant="ghost" disabled={!file.blob} onClick={() => file.blob && download(file.blob, file.name)}>{t.save}</Button>}
        <CopyButton size="sm" display="button" variant="soft" label={t.copy} disabled={!text} value={() => text!.blob.text()} />
      </header>
      {children}
      {text && text.letters > text.start.length && <Text size="sm" tone="muted">{t.cut(text.start.length.toLocaleString("en"), text.letters.toLocaleString("en"))}</Text>}
    </section>
  );
}

/** A text as it is, with the colors of its language. Nothing in it can become part of the page. */
export function CodeBox({ label, text, language, small = false }: { label: string; text: string; language?: CodeLanguage; small?: boolean }) {
  const { made } = useMade(async (signal) => (language ? { text, colors: (await colorTexts([text], language, { signal })).colors?.[0] ?? null } : null), text);
  // The colors of the text before would be in the wrong places.
  const colors = made?.text === text ? made.colors : null;
  return <pre className="code-box" data-small={small || undefined} tabIndex={0} role="region" aria-label={label}><Lines text={text} colors={colors} /></pre>;
}

function Lines({ text, colors }: { text: string; colors: Ranges | null }) {
  const groups = useMemo(() => {
    const lines = text.split("\n");
    return Array.from({ length: Math.ceil(lines.length / GROUP) }, (_, i) => lines.slice(i * GROUP, (i + 1) * GROUP));
  }, [text]);
  return groups.map((lines, g) => (
    <span key={g} className="code-lines" style={groups.length > 1 ? { contentVisibility: "auto", containIntrinsicHeight: `auto ${lines.length * 1.3}rem` } : undefined}>
      {lines.map((line, i) => (
        <span key={i}>
          {piecesOf(line, g * GROUP + i, colors, null).map(({ text: words, color, skipped }, k) => (skipped ? <i key={k} className="diff-skipped">{t.skipped(skipped)}</i> : color ? <span key={k} data-color={color}>{words}</span> : words))}
          {"\n"}
        </span>
      ))}
    </span>
  ));
}
