import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import SwapHoriz from "uireload/icons/SwapHoriz";
import { EMPTY, TextSide, type Side } from "../../components/TextSide";
import { ToolHead } from "../../components/ToolHead";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";
import { Changes, type Texts } from "./Changes";

const t = TOOL.diff;

/** Two texts to fill in, and then what is different between them. */
export default function DiffChecker({ tool }: ToolProps) {
  const [sides, setSides] = useState<readonly [Side, Side]>([EMPTY, EMPTY]);
  /** What is compared. It stays the same while the changes are in view. */
  const [texts, setTexts] = useState<Texts | null>(null);
  const [before, after] = sides;
  const set = (at: 0 | 1) => (side: Side) => setSides((now) => (at ? [now[0], side] : [side, now[1]]));
  const ready = before.text !== "" && after.text !== "";
  const endings = before.windows !== null && after.windows !== null && before.windows !== after.windows;
  const compare = () => setTexts({ before: before.text, after: after.text, file: after.name ?? before.name, names: [before.name ?? t.before, after.name ?? t.after] });
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace texts">
        {texts ? (
          <>
            {endings && <Alert size="sm" tone="info">{t.endings}</Alert>}
            <Changes tool={tool} texts={texts} onEdit={() => setTexts(null)} />
          </>
        ) : (
          <>
            <div className="text-sides">
              <TextSide label={t.before} side={before} onSide={set(0)} onOther={set(1)} />
              <TextSide label={t.after} side={after} onSide={set(1)} onOther={set(0)} />
            </div>
            <Stack direction="row" wrap spacing={1} alignItems="center" justifyContent="flex-end" className="texts-run">
              {!ready && <Text id="why-not" size="sm" tone="muted">{t.none}</Text>}
              <Button size="lg" startIcon={<SwapHoriz />} disabled={!before.text && !after.text} onClick={() => setSides([after, before])}>{t.swap}</Button>
              <Button size="lg" variant="solid" tone="primary" disabled={!ready} {...(ready ? {} : { "aria-describedby": "why-not" })} onClick={compare}>{t.run}</Button>
            </Stack>
          </>
        )}
      </div>
    </div>
  );
}
