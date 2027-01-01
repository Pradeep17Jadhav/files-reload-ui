import { useMemo, useRef, useState, type ReactNode } from "react";
import { Alert } from "uireload/components/alert";
import { CheckboxGroup } from "uireload/components/checkbox-group";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { ChoiceButtons, choicesOf } from "../../components/fields";
import { useEarlyText, useMade, useSettings } from "../../components/hooks";
import { StageNote } from "../../components/Stage";
import { CodeBox, TextOutput } from "../../components/TextOutput";
import { EMPTY, TextSide } from "../../components/TextSide";
import { ToolHead } from "../../components/ToolHead";
import type { Match } from "../../engines/text/regex";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { matchText } from "../../workers/text";
import type { ToolProps } from "../registry";

const t = TOOL.regex;
const LONGEST = 1_000_000;
/** More than this is not shown with its matches marked. */
const MARKED = 50_000;
const LISTED = 100;
const number = (value: number) => value.toLocaleString("en");

export default function RegexTester({ tool }: ToolProps) {
  const [pattern, setPattern] = useState("");
  const bar = useRef<HTMLDivElement>(null);
  useEarlyText(bar, setPattern);
  const [side, setSide] = useState(EMPTY);
  const [replacement, setReplacement] = useState("");
  const [{ flags, mode }, set] = useSettings(tool.id, { flags: "g", mode: "find" as keyof typeof t.modes });
  const replacing = mode === "replace";
  const tooLong = side.text.length > LONGEST;
  const filled = pattern !== "" && side.text !== "" && !tooLong;
  const { text } = side;
  const { made, busy, error } = useMade(async (signal) => ({ text, answer: await matchText(pattern, flags, text, replacing ? replacement : null, { signal }) }), JSON.stringify([pattern, flags, replacing && replacement, mode]) + text, { active: filled });
  const answer = filled && made?.text === text ? made.answer : null;
  const found = answer && "first" in answer ? answer : null;
  const replaced = useMemo(() => {
    const all = replacing ? found?.replaced ?? null : null;
    return all === null ? null : { start: all.slice(0, MARKED), letters: all.length, blob: new Blob([all], { type: "text/plain" }) };
  }, [found, replacing]);
  const matches = useMemo(() => found && !replacing && found.count ? { start: "", letters: 0, blob: new Blob([found.first.map((match) => text.slice(match.start, match.end)).join("\n")]) } : null, [found, replacing, text]);
  const invalid = answer && "invalid" in answer ? t.invalid(answer.invalid) : null;
  const note = (title: string, working = false): ReactNode => <div className="text-out"><StageNote busy={working} media={tool.icon} title={title} /></div>;
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace texts">
        <div ref={bar} className="regex-bar">
          <Textbox fullWidth className="regex-field" label={t.pattern} placeholder={t.example} value={pattern} autoComplete="off" autoCapitalize="none" spellCheck={false} invalid={!!invalid} helperText={invalid ?? t.rules} onValueChange={setPattern} />
          {replacing && <Textbox fullWidth className="regex-field" label={t.replacement} value={replacement} autoComplete="off" autoCapitalize="none" spellCheck={false} helperText={t.replacementHelp} onValueChange={setReplacement} />}
          <div className="text-bar">
            <ChoiceButtons size="sm" label={t.mode} value={mode} options={choicesOf(t.modes)} onChange={(next) => set({ mode: next })} />
            <CheckboxGroup size="sm" variant="chip" aria-label={t.flags} options={choicesOf(t.flagNames)} value={[...flags]} onValueChange={(next) => set({ flags: next.join("") })} />
          </div>
        </div>
        <div className="text-sides">
          <TextSide label={t.text} placeholder={t.hint} side={side} onSide={setSide} />
          <TextOutput label={replacing ? t.replaced : t.result} text={replaced ?? matches} {...(replacing ? { file: { name: t.name, blob: replaced?.blob } } : {})} note={found && (found.count ? t.found(number(found.count), found.more) : t.none)}>
            {tooLong ? <Alert tone="danger">{t.tooLong}</Alert>
              : filled && error ? <Alert tone="danger">{T.errors[error]}</Alert>
              : replaced ? <CodeBox label={t.replaced} text={replaced.start} />
              : found?.count ? (
                <div className="text-out">
                  <pre className="code-box" tabIndex={0} role="region" aria-label={t.result}>{marked(text, found.first)}</pre>
                  <MatchList matches={found.first} text={text} />
                  {found.count > LISTED && <Text size="sm" tone="muted">{t.listed(LISTED)}</Text>}
                </div>
              )
              : found ? note(t.none)
              : note(filled && !invalid ? T.run.working : t.empty, filled && busy && !invalid)}
          </TextOutput>
        </div>
      </div>
    </div>
  );
}

/** The beginning of the text, with a mark on each match. */
function marked(text: string, matches: readonly Match[]): ReactNode[] {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const { start, end } of matches) {
    if (start >= MARKED) break;
    parts.push(text.slice(at, start), <mark key={start} data-empty={start === end || undefined}>{text.slice(start, Math.min(end, MARKED))}</mark>);
    at = Math.min(end, MARKED);
  }
  return [...parts, text.slice(at, MARKED), text.length > MARKED ? "…" : ""];
}

const short = (text: string) => (text.length > 200 ? `${text.slice(0, 200)}…` : text);

function MatchList({ matches, text }: { matches: readonly Match[]; text: string }) {
  return (
    <ol className="regex-list">
      {matches.slice(0, LISTED).map(({ start, end, line, groups }) => (
        <li key={start}>
          <Text as="span" size="sm" tone="muted">{t.line(line)}</Text> <code>{short(text.slice(start, end)) || <i>{t.nothing}</i>}</code>
          {groups.length > 0 && <ul>{groups.map(({ name, text: words }, i) => <li key={i}><Text as="span" size="sm" tone="muted">{t.group(name)}</Text> {words === null ? <i>{t.notUsed}</i> : <code>{short(words)}</code>}</li>)}</ul>}
        </li>
      ))}
    </ol>
  );
}
