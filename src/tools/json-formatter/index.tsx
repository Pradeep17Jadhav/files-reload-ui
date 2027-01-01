import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import { ChoiceButtons, choicesOf } from "../../components/fields";
import { useMade, useSettings } from "../../components/hooks";
import { StageNote } from "../../components/Stage";
import { CodeBox, TextOutput } from "../../components/TextOutput";
import { EMPTY, TextSide } from "../../components/TextSide";
import { ToolHead } from "../../components/ToolHead";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { writeJson } from "../../workers/text";
import type { ToolProps } from "../registry";

const t = TOOL.json;

export default function JsonFormatter({ tool }: ToolProps) {
  const [side, setSide] = useState(EMPTY);
  const [{ indent, sort }, set] = useSettings(tool.id, { indent: "  " as keyof typeof t.indents, sort: false });
  const filled = side.text.trim() !== "";
  const { made, busy, error } = useMade((signal) => writeJson(side.text, indent, sort, { signal }), `${indent}|${sort}|${side.text}`, { active: filled });
  const answer = filled ? made : null;
  const text = answer && "blob" in answer ? answer : null;
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace texts">
        <Stack direction="row" wrap spacing={2} alignItems="center" className="text-bar">
          <ChoiceButtons size="sm" label={t.spaces} value={indent} options={choicesOf(t.indents)} onChange={(next) => set({ indent: next })} />
          <Switch label={t.sort} checked={sort} onCheckedChange={(next) => set({ sort: next })} />
        </Stack>
        <div className="text-sides">
          <TextSide label={t.input} placeholder={t.hint} side={side} onSide={setSide} />
          <TextOutput label={t.output} text={text} file={{ name: t.name, blob: text?.blob }} note={text && t.valid}>
            {text ? <CodeBox label={t.output} text={text.start} language="json" />
              : answer && "problem" in answer ? (
                <div className="text-out">
                  <Alert tone="danger" title={t.wrong}>{t.place(answer.line, answer.column)}: {t.problems[answer.problem]}</Alert>
                  <pre className="code-box" data-small>{lineOf(side.text, answer.line, answer.column)}</pre>
                </div>
              )
              : filled && error ? <Alert tone="danger">{T.errors[error]}</Alert>
              : <div className="text-out"><StageNote busy={filled && busy} media={tool.icon} title={filled ? T.run.working : t.empty} /></div>}
          </TextOutput>
        </div>
      </div>
    </div>
  );
}

/** What is around a place, with the letter at this place marked. */
function lineOf(text: string, line: number, column: number) {
  const words = text.split("\n", line)[line - 1] ?? "";
  const from = Math.max(0, column - 40);
  return <>{from > 0 && "…"}{words.slice(from, column - 1)}<mark>{words[column - 1] ?? " "}</mark>{words.slice(column, column + 40)}</>;
}
