import { Alert } from "uireload/components/alert";
import { CopyButton } from "uireload/components/copy-button";
import { KeyValueList } from "uireload/components/key-value-list";
import { Spinner } from "uireload/components/spinner";
import { Text } from "uireload/components/text";
import { useFileState } from "../../components/hooks";
import { useSharp } from "../../components/image/Preview";
import { areaStyle, PictureFrame } from "../../components/PictureFrame";
import { StageFigure } from "../../components/Stage";
import { Task, type Answer } from "../../components/Task";
import { joinedName, type ImageEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import type { FoundCode } from "../../engines/image/codes";
import { readCode, type ReadCode } from "../../lib/codes";
import { pictureKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { findCodes } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.scanCode;
type Found = Answer<FoundCode[]> | null;

/** Shows what the codes in a picture say. It never opens any of it. */
export default function QrCodeScanner({ tool }: ToolProps) {
  const answers = useFileState<Found>(() => null);
  const codesOf = (entry: ImageEntry): FoundCode[] => { const answer = answers.of(entry); return answer && "value" in answer ? answer.value : []; };
  return (
    <Workspace<ImageEntry>
      tool={tool}
      runLabel={t.run}
      settings={null}
      background={({ ready }) => ready.map((entry) => !answers.of(entry) && <Task key={pictureKey(entry.work)} run={(run) => findCodes(entry.work, run)} onAnswer={(answer) => answers.set(entry, () => answer)} />)}
      blocked={({ ready }) => (ready.some((entry) => !answers.of(entry)) ? t.looking : ready.some((entry) => codesOf(entry).length) ? null : t.none)}
      stage={({ active }) => <Marked key={pictureKey(active.work)} entry={active} codes={codesOf(active)} busy={!answers.of(active)} />}
      options={({ active }) => <Codes answer={answers.of(active)} />}
      all={async (entries) => {
        const text = entries.map((entry) => ({ entry, codes: codesOf(entry) })).filter(({ codes }) => codes.length)
          .map(({ entry, codes }) => [...(entries.length > 1 ? [`${entry.work.name}:`] : []), ...codes.map((code) => code.text)].join("\n\n")).join("\n\n");
        return [{ name: `${entries.length > 1 ? "" : `${joinedName(entries, "")}-`}${t.name}.txt`, blob: new Blob([`${text}\n`], { type: "text/plain" }), kind: "txt" }];
      }}
    />
  );
}

/** The picture, with a number on each code when there are several. */
function Marked({ entry, codes, busy }: { entry: ImageEntry; codes: readonly FoundCode[]; busy: boolean }) {
  const src = useSharp(entry);
  return (
    <StageFigure busy={busy}>
      <PictureFrame src={src} alt={entry.work.name} size={entry.image}>
        {codes.map(({ area }, i) => <span key={i} className="found-code" style={areaStyle(area)}>{codes.length > 1 && <b>{i + 1}</b>}</span>)}
      </PictureFrame>
    </StageFigure>
  );
}

function Codes({ answer }: { answer: Found }) {
  if (!answer) return <p className="found-looking" role="status"><Spinner size="sm" /> {t.looking}</p>;
  if ("error" in answer) return <Alert size="sm" tone="danger">{T.errors[answer.error]}</Alert>;
  const codes = answer.value;
  if (!codes.length) return <Alert size="sm" tone="warning" title={t.none}>{t.noneHelp}</Alert>;
  return (
    <>
      <Text size="sm" tone="muted" role="status">{t.found(codes.length)}</Text>
      <ul className="found-codes">{codes.map(({ text }, i) => <li key={i}><Code text={text} number={i + 1} several={codes.length > 1} /></li>)}</ul>
    </>
  );
}

/** What a code is made for, in words. */
function partsOf(code: ReadCode): { label: string; value: string }[] {
  switch (code.kind) {
    case "link": return [{ label: t.site, value: code.site }];
    case "wifi": return [
      { label: t.network, value: code.name },
      { label: t.password, value: code.password || t.noPassword },
      { label: t.safety, value: TOOL.makeCode.safeties[code.safety] },
      ...(code.hidden ? [{ label: t.hidden, value: t.yes }] : []),
    ];
    case "upi": return [{ label: t.payee, value: code.name }, { label: t.id, value: code.id }, { label: t.amount, value: code.amount && `₹${code.amount}` }, { label: t.note, value: code.note }].filter(({ value }) => value);
    default: return [];
  }
}

function Code({ text, number, several }: { text: string; number: number; several: boolean }) {
  const code = readCode(text);
  const parts = partsOf(code);
  const careful = code.kind in t.careful ? t.careful[code.kind as keyof typeof t.careful] : null;
  return (
    <>
      <header>
        <Text as="h3" size="sm" weight="semibold">{several ? `${t.number(number)}: ${t.kinds[code.kind]}` : t.kinds[code.kind]}</Text>
        <CopyButton size="sm" value={text} aria-label={t.copy(number)} />
      </header>
      {parts.length > 0 && <KeyValueList size="sm" layout="columns" items={parts} />}
      <pre tabIndex={0} dir="auto" aria-label={t.all}>{text}</pre>
      {careful && <Text size="sm" tone="muted">{careful}</Text>}
    </>
  );
}
