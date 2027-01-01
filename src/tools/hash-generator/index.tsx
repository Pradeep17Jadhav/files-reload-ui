import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { CopyButton } from "uireload/components/copy-button";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { useMade } from "../../components/hooks";
import { StageNote } from "../../components/Stage";
import { EMPTY, TextSide } from "../../components/TextSide";
import { ToolHead } from "../../components/ToolHead";
import type { HashName } from "../../engines/text/hash";
import { formatBytes } from "../../lib/format";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { hashFile } from "../../workers/text";
import type { ToolProps } from "../registry";

const t = TOOL.hash;
/** People found ways to make two files with the same one. */
const WEAK: readonly string[] = ["SHA-1", "MD5"];

export default function HashGenerator({ tool }: ToolProps) {
  const [side, setSide] = useState(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [done, setDone] = useState(0);
  const [expected, setExpected] = useState("");
  const filled = file !== null || side.text !== "";
  const key = file ? `${file.name}|${file.size}|${file.lastModified}` : side.text;
  const { made, error } = useMade(async (signal) => ({ key, hashes: await hashFile(file ?? new Blob([side.text]), { signal, onProgress: setDone }) }), key, { active: filled });
  // Those of an earlier text must not be taken for those of this one.
  const hashes = filled && made?.key === key ? (Object.entries(made.hashes) as [HashName, string][]) : null;
  const wanted = expected.replace(/^(?:sha-?\d+|md5):/i, "").replace(/\s+/g, "").toLowerCase();
  const match = wanted && hashes?.find(([, hash]) => hash === wanted)?.[0];
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace texts">
        <div className="text-sides">
          <TextSide label={t.input} placeholder={t.hint} side={file ? { ...EMPTY, name: file.name } : side} onSide={(next) => { setFile(null); setSide(next); }} onFile={(next) => { setDone(0); setFile(next); }}>
            {file && <p className="text-long">{T.textField.file(formatBytes(file.size))}</p>}
          </TextSide>
          <section className="text-side" aria-label={t.output}>
            <header><Text as="h2" size="md" weight="semibold">{t.output}</Text></header>
            {hashes ? (
              <div className="text-out hashes">
                {hashes.map(([name, hash]) => (
                  <div key={name}>
                    <Text size="sm" weight="semibold">{name}{WEAK.includes(name) && <Text as="span" size="sm" tone="muted"> · {t.weak}</Text>}</Text>
                    <CopyButton fullWidth display="field" size="sm" label={`${T.textField.copy} ${name}`} value={hash} />
                  </div>
                ))}
                <Textbox fullWidth label={t.compare} placeholder={t.compareHint} value={expected} autoComplete="off" spellCheck={false} clearable onValueChange={setExpected} />
                {wanted && (match ? <Alert size="sm" tone="success">{t.same(match)}</Alert> : <Alert size="sm" tone="danger">{t.different}</Alert>)}
              </div>
            ) : filled && error ? <Alert tone="danger">{T.errors[error]}</Alert>
              : <div className="text-out"><StageNote busy={filled} media={tool.icon} title={!filled ? t.empty : file ? `${t.working} ${Math.round(done * 100)}%` : T.run.working} /></div>}
          </section>
        </div>
      </div>
    </div>
  );
}
