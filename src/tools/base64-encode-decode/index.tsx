import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import { ChoiceButtons, choicesOf } from "../../components/fields";
import { useBlobUrl, useMade } from "../../components/hooks";
import { StageNote } from "../../components/Stage";
import { CodeBox, TextOutput } from "../../components/TextOutput";
import { EMPTY, TextSide } from "../../components/TextSide";
import { ToolHead } from "../../components/ToolHead";
import { MIME, shownByBrowsers, type FileKind } from "../../lib/fileType";
import { formatBytes } from "../../lib/format";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { decodeText, encodeFile } from "../../workers/text";
import type { Decoded, LongText } from "../../workers/text.worker";
import type { ToolProps } from "../registry";

const t = TOOL.base64;
type Mode = keyof typeof t.modes;
const LARGEST = 100_000_000;

export default function Base64({ tool }: ToolProps) {
  const [mode, setMode] = useState<Mode>("encode");
  const [side, setSide] = useState(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [tooLarge, setTooLarge] = useState(false);
  const [safe, setSafe] = useState(false);
  const [address, setAddress] = useState(false);
  const [done, setDone] = useState(0);
  const encoding = mode === "encode";
  const source = encoding ? file : null;
  const filled = source !== null || side.text !== "";
  const { made, busy, error } = useMade(async (signal) => (encoding
    ? { encoded: await encodeFile(source ?? new Blob([side.text]), safe && !address, address ? source?.type || (source ? "application/octet-stream" : "text/plain;charset=utf-8") : null, { signal, onProgress: setDone }) }
    : { decoded: await decodeText(side.text, { signal }) }), `${mode}|${safe}|${address}|${source ? `${source.name}|${source.size}|${source.lastModified}` : side.text}`, { active: filled });
  const answer = filled && made && (encoding ? "encoded" in made : "decoded" in made) ? made : null;
  const decoded = answer && "decoded" in answer ? answer.decoded ?? null : null;
  const text: LongText | null = answer && "encoded" in answer ? answer.encoded! : decoded && "file" in decoded ? decoded.text : null;
  const change = (next: Mode) => {
    // The result becomes the start, as people expect from going back.
    if (text && text.letters === text.start.length) { setSide({ ...EMPTY, text: text.start }); setFile(null); }
    else if (file) setFile(null);
    setMode(next);
  };
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace texts">
        <Stack direction="row" wrap spacing={2} alignItems="center" className="text-bar">
          <ChoiceButtons size="sm" label={t.mode} value={mode} options={choicesOf(t.modes)} onChange={change} />
          {encoding && <Switch label={t.safe} checked={safe && !address} disabled={address} onCheckedChange={setSafe} />}
          {encoding && <Switch label={t.address} checked={address} onCheckedChange={setAddress} />}
        </Stack>
        {tooLarge && <Alert size="sm" tone="danger" dismissible onDismiss={() => setTooLarge(false)}>{t.tooLarge}</Alert>}
        <div className="text-sides">
          <TextSide key={mode} label={encoding ? t.plain : t.encoded} placeholder={t.hint[mode]} side={source ? { ...EMPTY, name: source.name } : side}
            onSide={(next) => { setFile(null); setSide(next); }}
            {...(encoding ? { onFile: (next: File) => { setTooLarge(next.size > LARGEST); if (next.size <= LARGEST) { setDone(0); setFile(next); } } } : {})}>
            {source && <p className="text-long">{T.textField.file(formatBytes(source.size))}</p>}
          </TextSide>
          <TextOutput label={encoding ? t.encoded : t.plain} text={text} file={encoding ? { name: t.name, blob: text?.blob } : { name: `${t.decoded}.${kindOf(decoded) ?? "bin"}`, blob: decoded && "file" in decoded ? decoded.file : undefined }}>
            {text ? <CodeBox label={encoding ? t.encoded : t.plain} text={text.start} />
              : decoded ? <div className="text-out"><NotText decoded={decoded} /></div>
              : filled && error ? <Alert tone="danger">{T.errors[error]}</Alert>
              : <div className="text-out"><StageNote busy={filled && busy} media={tool.icon} title={!filled ? t.empty : source ? `${t.working} ${Math.round(done * 100)}%` : T.run.working} /></div>}
          </TextOutput>
        </div>
      </div>
    </div>
  );
}

const kindOf = (decoded: Decoded | null): FileKind | null => (decoded && "file" in decoded && decoded.kind in MIME ? (decoded.kind as FileKind) : null);

/** Another kind of file, or something that is no Base64. */
function NotText({ decoded }: { decoded: Decoded }) {
  const kind = kindOf(decoded);
  const url = useBlobUrl("file" in decoded && kind && shownByBrowsers(kind) ? decoded.file : null);
  if ("wrong" in decoded) return <Alert tone="danger">{decoded.wrong === null ? t.wrongEnd : t.wrongLetter(decoded.wrong)}</Alert>;
  return (
    <>
      <Alert tone="info">{t.file(kind?.toUpperCase() ?? t.unknown, formatBytes(decoded.file.size))}</Alert>
      {url && <img className="text-picture" src={url} alt={t.picture} />}
    </>
  );
}
