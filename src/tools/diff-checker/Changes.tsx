import { useMemo, useState } from "react";
import { Button } from "uireload/components/button";
import { IconButton } from "uireload/components/icon-button";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import ArrowDown from "uireload/icons/ArrowDown";
import ArrowLeft from "uireload/icons/ArrowLeft";
import ArrowUp from "uireload/icons/ArrowUp";
import { ChoiceButtons, ChoiceList, choicesOf } from "../../components/fields";
import { useMade, useMedia, useSettings } from "../../components/hooks";
import { StageNote } from "../../components/Stage";
import { LANGUAGES, languageOfFile, type CodeLanguage } from "../../engines/text/languages";
import { rowsOf } from "../../engines/text/rows";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { colorTexts, compareTexts } from "../../workers/text";
import type { ToolMeta } from "../registry";
import { DiffTable } from "./DiffTable";

const t = TOOL.diff;

export interface Texts {
  before: string;
  after: string;
  /** The name of a file tells the language. */
  file: string | null;
  names: readonly [before: string, after: string];
}

/** Colors for longer texts take too long. */
const COLORED = 1_000_000;
const CODES = (Object.keys(LANGUAGES) as CodeLanguage[]).map((value) => ({ value, label: LANGUAGES[value].name }));
const NONE: ReadonlySet<number> = new Set();

/** What is different between two texts, with the choices for how to see it. */
export function Changes({ tool, texts, onEdit }: { tool: ToolMeta; texts: Texts; onEdit(): void }) {
  const [settings, set] = useSettings(tool.id, { view: "split" as keyof typeof t.views, ignoreSpaces: false, onlyChanges: true });
  const { ignoreSpaces, onlyChanges } = settings;
  const narrow = useMedia("(width < 48rem)");
  const oneColumn = narrow || settings.view === "one";
  const [language, setLanguage] = useState<CodeLanguage | "auto" | "plain">("auto");
  const [opened, setOpened] = useState(NONE);
  /** Counts on past the last change, so that going around with only one still brings it back into view. */
  const [step, setStep] = useState<number | null>(null);
  const { before, after } = texts;

  const { made: found, failed } = useMade(async (signal) => ({ ignoreSpaces, ...await compareTexts(before, after, ignoreSpaces, { signal }) }), String(ignoreSpaces));
  const colored = language !== "plain" && before.length + after.length <= COLORED;
  const wanted = language === "auto" || language === "plain" ? (texts.file && languageOfFile(texts.file)) || null : language;
  const { made: painted } = useMade((signal) => colorTexts([before, after], wanted, { signal }), String(wanted), { active: colored });
  const colors = colored ? painted?.colors ?? null : null;
  const list = useMemo(() => found && rowsOf(found, { oneColumn, onlyChanges, opened }), [found, oneColumn, onlyChanges, opened]);

  if (failed) return <StageNote title={T.errors.internal} actions={<Button onClick={onEdit}>{t.edit}</Button>} />;
  if (!found || !list) return <StageNote busy title={t.comparing} actions={<Button onClick={onEdit}>{T.run.cancel}</Button>} />;
  const equal = !found.removed && !found.added;
  const count = list.changes.length;
  const at = step === null ? null : ((step % count) + count) % count;
  const go = (way: 1 | -1) => setStep(step === null ? (way > 0 ? 0 : -1) : step + way);
  // Other rows are numbered anew, so the place in them is no longer the same.
  const change = (patch: Parameters<typeof set>[0]) => { set(patch); setOpened(NONE); setStep(null); };
  return (
    <>
      <div className="diff-bar">
        <Button startIcon={<ArrowLeft />} onClick={onEdit}>{t.edit}</Button>
        {!equal && (
          <>
            <p className="diff-counts" role="status"><span data-change="removed">{t.removed(found.removed)}</span> <span data-change="added">{t.added(found.added)}</span></p>
            <span className="diff-steps">
              <IconButton size="sm" variant="ghost" aria-label={t.previous} title={t.previous} onClick={() => go(-1)}><ArrowUp /></IconButton>
              <Text as="span" size="sm" tone="muted" role="status">{t.place(at === null ? null : at + 1, count)}</Text>
              <IconButton size="sm" variant="ghost" aria-label={t.next} title={t.next} onClick={() => go(1)}><ArrowDown /></IconButton>
            </span>
          </>
        )}
        <span className="diff-choices">
          <Switch label={t.spaces} checked={ignoreSpaces} onCheckedChange={(next) => change({ ignoreSpaces: next })} />
          <Switch label={t.only} checked={onlyChanges} onCheckedChange={(next) => change({ onlyChanges: next })} />
          <ChoiceList size="sm" label={t.language} value={language} onChange={setLanguage}
            options={[{ value: "auto", label: painted?.language && language === "auto" ? t.guessed(LANGUAGES[painted.language].name) : t.guess }, { value: "plain", label: t.plain }, ...CODES]} />
          {!narrow && <ChoiceButtons size="sm" label={t.view} value={settings.view} options={choicesOf(t.views)} onChange={(view) => change({ view })} />}
        </span>
      </div>
      {!colored && language !== "plain" && <Text size="sm" tone="muted">{t.noColors}</Text>}
      {equal
        ? <StageNote announce tone="success" title={before === after ? t.same : t.sameSpaces} />
        : (
          <DiffTable key={`${oneColumn} ${onlyChanges} ${found.ignoreSpaces}`} texts={texts} found={found} colors={colors} rows={list.rows} oneColumn={oneColumn} goal={at === null ? null : list.changes[at]!} step={step}
            onOpen={(fold) => { setOpened((now) => new Set([...now, fold])); setStep(null); }} />
        )}
    </>
  );
}
