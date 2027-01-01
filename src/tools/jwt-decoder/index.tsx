import { useMemo, useState } from "react";
import { Alert } from "uireload/components/alert";
import { KeyValueList } from "uireload/components/key-value-list";
import { Text } from "uireload/components/text";
import { StageNote } from "../../components/Stage";
import { CodeBox, TextOutput } from "../../components/TextOutput";
import { EMPTY, TextSide } from "../../components/TextSide";
import { ToolHead } from "../../components/ToolHead";
import { readToken, type Token } from "../../engines/text/jwt";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.jwt;
/** Real ones are far shorter. */
const LONGEST = 200_000;

export default function JwtDecoder({ tool }: ToolProps) {
  const [side, setSide] = useState(EMPTY);
  const token = useMemo(() => (side.text.length <= LONGEST ? readToken(side.text) : null), [side.text]);
  const payload = useMemo(() => (token?.payload ? { start: token.payload, letters: token.payload.length, blob: new Blob([token.payload]) } : null), [token]);
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace texts">
        <div className="text-sides">
          <div className="jwt-in">
            <TextSide label={t.input} placeholder={t.hint} side={side} onSide={setSide} />
            <Alert size="sm" tone="warning">{t.careful}</Alert>
          </div>
          <TextOutput label={t.payload} text={payload}>
            {token ? <Content token={token} /> : (
              <div className="text-out">{side.text.trim() ? <Alert tone="danger">{t.wrong}</Alert> : <StageNote media={tool.icon} title={t.empty} />}</div>
            )}
          </TextOutput>
        </div>
      </div>
    </div>
  );
}

function Content({ token: { header, payload, algorithm, times } }: { token: Token }) {
  const now = Date.now() / 1000;
  const state = times.exp !== undefined && times.exp <= now ? "expired" : times.nbf !== undefined && times.nbf > now ? "notYet" : times.exp !== undefined ? "running" : null;
  const items = (["iat", "nbf", "exp"] as const).flatMap((name) => (times[name] === undefined ? [] : [{ label: t.times[name], value: new Date(times[name] * 1000).toLocaleString() }]));
  return (
    <div className="text-out">
      {payload === null ? <Alert size="sm" tone="info">{t.encrypted}</Alert> : <CodeBox label={t.payload} text={payload} language="json" />}
      {state && <Alert size="sm" tone={state === "running" ? "info" : "warning"}>{t[state]}</Alert>}
      {items.length > 0 && <KeyValueList size="sm" layout="columns" items={items} />}
      <Text as="h2" size="md" weight="semibold">{t.header}</Text>
      {algorithm?.toLowerCase() === "none" && <Alert size="sm" tone="danger">{t.none}</Alert>}
      <CodeBox small label={t.header} text={header} language="json" />
    </div>
  );
}
