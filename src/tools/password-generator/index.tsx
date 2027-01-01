import { useEffect, useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { CheckboxGroup } from "uireload/components/checkbox-group";
import { CopyButton } from "uireload/components/copy-button";
import { Meter } from "uireload/components/meter";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import Refresh from "uireload/icons/Refresh";
import { ChoiceButtons, choicesOf, SliderField } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { ToolHead } from "../../components/ToolHead";
import { bitsOf, LETTERS, lettersOf, makePassword, type LetterKind } from "../../lib/passwords";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.password;
const KINDS = Object.keys(LETTERS) as LetterKind[];
const COUNTS = [1, 5, 10].map((value) => ({ value, label: String(value) }));
/** How much is enough against a computer that tries billions of them each second. */
const strengthOf = (bits: number): keyof typeof t.strength => (bits < 50 ? "weak" : bits < 75 ? "fair" : bits < 110 ? "strong" : "best");
const TONE = { weak: "danger", fair: "warning", strong: "success", best: "success" } as const;

/** Only the choices are remembered. The passwords are only ever in this page. */
export default function PasswordGenerator({ tool }: ToolProps) {
  const [{ kind, length, digits, sets, clear, count }, set] = useSettings(tool.id, { kind: "password" as keyof typeof t.kinds, length: 20, digits: 6, sets: KINDS as string[], clear: false, count: 1 });
  const [round, setRound] = useState(0);
  const [passwords, setPasswords] = useState<string[]>([]);
  const pin = kind === "pin";
  const letters = lettersOf(pin ? ["digits"] : KINDS.filter((each) => sets.includes(each)), clear && !pin);
  const long = pin ? digits : length;
  const key = letters.join(" ");
  // Not while the page is drawn, since the one that is saved with the site must have none.
  useEffect(() => setPasswords(Array.from({ length: count }, () => makePassword(long, letters))), [key, long, count, round]);
  const bits = bitsOf(long, letters);
  const strength = strengthOf(bits);
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace solo">
        <div className="stage">
          <ul className="passwords" aria-label={t.yours} data-one={count === 1 || undefined}>
            {passwords.map((password, i) => (
              <li key={i}><code>{password}</code><CopyButton label={t.copy(i + 1)} value={password} /></li>
            ))}
          </ul>
          {!pin && <Meter size="sm" label={t.strength[strength]} value={Math.min(bits, 128)} max={128} tone={TONE[strength]} formatValue={() => t.bits(bits)} />}
        </div>
        <Tile as="aside" className="panel" maxHeight="100%" aria-label={tool.name} footer={
          <Stack spacing={1} className="run">
            <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Refresh />} disabled={!key} onClick={() => setRound(round + 1)}>{t.again}</Button>
            {count > 1 && <CopyButton fullWidth display="button" variant="outline" label={t.copyAll} value={passwords.join("\n")} />}
          </Stack>
        }>
          <div className="options">
            <ChoiceButtons size="sm" label={t.kind} value={kind} options={choicesOf(t.kinds)} onChange={(next) => set({ kind: next })} />
            {pin
              ? <SliderField label={t.length} value={digits} min={4} max={12} onChange={(next) => set({ digits: next })} />
              : (
                <>
                  <SliderField label={t.length} value={length} min={8} max={64} onChange={(next) => set({ length: next })} />
                  <CheckboxGroup size="sm" variant="chip" label={t.letters} options={choicesOf(t.sets)} value={sets} onValueChange={(next) => next.length && set({ sets: next })} />
                  <Switch label={t.clear} checked={clear} onCheckedChange={(next) => set({ clear: next })} />
                </>
              )}
            <ChoiceButtons size="sm" label={t.count} value={count} options={COUNTS} onChange={(next) => set({ count: next })} />
            <Text size="sm" tone="muted">{t.kept}</Text>
            {pin && <Alert size="sm" tone="info">{t.pinHelp}</Alert>}
          </div>
        </Tile>
      </div>
    </div>
  );
}
