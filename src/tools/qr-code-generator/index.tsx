import { useDeferredValue, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { PasswordField } from "uireload/components/password-field";
import { QRCode } from "uireload/components/qr-code";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { Tile } from "uireload/components/tile";
import Download from "uireload/icons/Download";
import { CopyResult } from "../../components/CopyResult";
import { ChoiceButtons, ChoiceList, choicesOf, ColorField } from "../../components/fields";
import { useEarlyText, useSettings } from "../../components/hooks";
import { MoreOptions } from "../../components/MoreOptions";
import { StageNote } from "../../components/Stage";
import { ToolHead } from "../../components/ToolHead";
import { isAmount, isUpiId, upiText, wifiText, type Upi, type Wifi } from "../../lib/codes";
import { download } from "../../lib/download";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";
import { canBeRead, savedAs } from "./picture";

const t = TOOL.makeCode;
type Kind = keyof typeof t.kinds;
/** Only how the code looks is remembered, never what is in it. */
const LOOKS = { shape: "square" as keyof typeof t.shapes, color: "#000000", background: "#ffffff", level: "M" as keyof typeof t.levels, size: 1000 };
const SIZES = [500, 1000, 2000, 4000].map((value) => ({ value, label: t.pixels(value) }));

export default function QrCodeGenerator({ tool }: ToolProps) {
  const [looks, set] = useSettings(tool.id, LOOKS);
  const { shape, color, background, level, size } = looks;
  const [kind, setKind] = useState<Kind>("text");
  const [text, setText] = useState("");
  const [wifi, setWifi] = useState<Wifi>({ name: "", password: "", safety: "WPA", hidden: false });
  const [upi, setUpi] = useState<Upi>({ id: "", name: "", amount: "", note: "" });
  const wrongId = upi.id.trim() !== "" && !isUpiId(upi.id);
  const wrongAmount = upi.amount.trim() !== "" && !isAmount(upi.amount);

  const values: Record<Kind, string | null> = {
    text: text.trim() ? text : null,
    wifi: wifi.name && (wifi.safety === "nopass" || wifi.password) ? wifiText(wifi) : null,
    upi: isUpiId(upi.id) && upi.name.trim() && !wrongAmount ? upiText(upi) : null,
  };
  const value = useDeferredValue(values[kind]);
  const place = useRef<HTMLDivElement>(null);
  const fieldsPlace = useRef<HTMLDivElement>(null);
  useEarlyText(fieldsPlace, setText);
  const [tooLong, setTooLong] = useState(false);
  // The component says so in the place of the code, and only its picture tells whether it could make one.
  useEffect(() => setTooLong(value !== null && !place.current?.querySelector("svg")), [value, level]);
  const reason = value === null ? (kind === "upi" && (wrongId || wrongAmount) ? t.wrong : t.empty[kind]) : tooLong ? t.tooLong : null;
  const save = async (format: "png" | "svg") => {
    const code = place.current?.querySelector("svg");
    if (code) download(await savedAs(code, format, size, background), `${t.name}.${format}`);
  };

  const fields: Record<Kind, ReactNode> = {
    text: <Textbox fullWidth multiline rows={3} className="long-field" label={t.text} placeholder={t.textExample} value={text} onValueChange={setText} />,
    wifi: (
      <>
        <Textbox fullWidth label={t.wifi} value={wifi.name} autoComplete="off" spellCheck={false} onValueChange={(name) => setWifi({ ...wifi, name })} />
        <ChoiceList label={t.safety} value={wifi.safety} options={choicesOf(t.safeties)} onChange={(safety) => setWifi({ ...wifi, safety })} />
        {wifi.safety !== "nopass" && (
          <PasswordField fullWidth label={t.password} value={wifi.password} autoComplete="off" onValueChange={(password) => setWifi({ ...wifi, password })}
            {...(wifi.safety === "WPA" && wifi.password && (wifi.password.length < 8 || wifi.password.length > 64) ? { status: "warning" as const, helperText: t.short } : {})} />
        )}
        <Switch label={t.hidden} checked={wifi.hidden} onCheckedChange={(hidden) => setWifi({ ...wifi, hidden })} />
      </>
    ),
    upi: (
      <>
        <Textbox fullWidth label={t.upi} placeholder={t.upiExample} value={upi.id} autoComplete="off" autoCapitalize="none" spellCheck={false} invalid={wrongId} helperText={wrongId ? t.wrongUpi : undefined} onValueChange={(id) => setUpi({ ...upi, id })} />
        <Textbox fullWidth label={t.payee} value={upi.name} autoComplete="off" onValueChange={(name) => setUpi({ ...upi, name })} />
        <Textbox fullWidth label={t.amount} inputMode="decimal" value={upi.amount} autoComplete="off" invalid={wrongAmount} helperText={wrongAmount ? t.wrongAmount : t.amountHelp} onValueChange={(amount) => setUpi({ ...upi, amount })} />
        <Textbox fullWidth label={t.note} value={upi.note} autoComplete="off" onValueChange={(note) => setUpi({ ...upi, note })} />
        <Text size="sm" tone="muted">{t.check}</Text>
      </>
    ),
  };
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace solo">
        <div className="stage">
          {value === null
            ? <StageNote media={tool.icon} title={t.empty[kind]} />
            : (
              <div ref={place} className="code-stage">
                <QRCode className="code-picture" value={value} label={t.code} shape={shape} color={color} background={background} errorLevel={level} />
              </div>
            )}
        </div>
        <Tile as="aside" className="panel" maxHeight="100%" aria-label={tool.name} footer={
          <Stack spacing={1} className="run">
            {reason && <Text id="why-not" size="sm" tone="muted">{reason}</Text>}
            <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Download />} disabled={reason !== null} {...(reason ? { "aria-describedby": "why-not" } : {})} onClick={() => void save("png")}>{t.png}</Button>
            <Button fullWidth startIcon={<Download />} disabled={reason !== null} onClick={() => void save("svg")}>{t.svg}</Button>
            <CopyResult kind="png" disabled={reason !== null} get={() => savedAs(place.current!.querySelector("svg")!, "png", size, background)} />
          </Stack>
        }>
          <div ref={fieldsPlace} className="options">
            <ChoiceButtons size="sm" label={t.kind} value={kind} options={choicesOf(t.kinds)} onChange={setKind} />
            {fields[kind]}
            {!canBeRead(color, background) && <Alert size="sm" tone="warning">{t.pale}</Alert>}
            <MoreOptions more={t.looks} less={t.lessLooks}>
              <ChoiceButtons size="sm" label={t.shape} value={shape} options={choicesOf(t.shapes)} onChange={(next) => set({ shape: next })} />
              <ColorField label={t.color} value={color} onChange={(next) => set({ color: next })} />
              <ColorField label={t.background} value={background} onChange={(next) => set({ background: next })} />
              <ChoiceList label={t.level} value={level} options={choicesOf(t.levels)} onChange={(next) => set({ level: next })} />
              <ChoiceList label={t.size} value={size} options={SIZES} onChange={(next) => set({ size: next })} />
            </MoreOptions>
          </div>
        </Tile>
      </div>
    </div>
  );
}
