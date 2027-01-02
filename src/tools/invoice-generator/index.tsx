import { useEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { DateField } from "uireload/components/date-field";
import { IconButton } from "uireload/components/icon-button";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { Tile } from "uireload/components/tile";
import Add from "uireload/icons/Add";
import DeleteOutlined from "uireload/icons/DeleteOutlined";
import Download from "uireload/icons/Download";
import { setUnsaved } from "../../app/session";
import { ChoiceButtons, ChoiceList, choicesOf } from "../../components/fields";
import { useEarlyText, useMade } from "../../components/hooks";
import { Pair } from "../../components/layout";
import { PictureUpload } from "../../components/PictureUpload";
import { StageNote } from "../../components/Stage";
import { ToolHead } from "../../components/ToolHead";
import { download } from "../../lib/download";
import { errorCode, type ErrorCode } from "../../lib/errors";
import { isGstin, isTaxed, stateOf, STATES, sumsOf, type Invoice, type InvoiceLine, type Party, type StateCode } from "../../lib/invoice";
import { parseNumber } from "../../lib/rupees";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";
import { keepBusiness, savedBusiness } from "./business";
import { Pages } from "./Pages";

const t = TOOL.invoice;
type Part = keyof typeof t.parts;
const NOBODY: Party = { name: "", address: "", gstin: "", state: "", contact: "" };
const LINE: InvoiceLine = { text: "", code: "", quantity: "1", unit: "", price: "", discount: "", rate: "18" };
const EMPTY: Invoice = {
  kind: "tax", withTax: false, number: "INV-001", date: null, due: null, seller: NOBODY, buyer: NOBODY, delivery: "", place: "", reverse: false, round: true,
  lines: [LINE], method: "", payment: "", notes: "", copy: "",
};
const PLACES = (Object.entries(STATES) as [StateCode, string][]).map(([value, label]) => ({ value, label: `${label} (${value})` }));
/** More would make a PDF that nobody reads, and a slow form. */
const MOST = 200;
const today = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };

/** What is missing before it can be saved, in words, and the part where it belongs. */
function missing(invoice: Invoice): string | null {
  const need = t.missing;
  if (!invoice.seller.name.trim()) return need.seller;
  if (!invoice.number.trim()) return need.number;
  if (!invoice.date) return need.date;
  if (isTaxed(invoice) && (!invoice.seller.state || !(invoice.place || invoice.buyer.state))) return need.state;
  const { lines } = sumsOf(invoice);
  const wrong = lines.findIndex((line, i) => !line && !isBlank(invoice.lines[i]!));
  if (wrong >= 0) return need.line(wrong + 1);
  return lines.some(Boolean) ? null : need.items;
}
const isBlank = ({ text, price, code }: InvoiceLine) => !text.trim() && !price.trim() && !code.trim();

export default function InvoiceGenerator({ tool }: ToolProps) {
  const [invoice, setInvoice] = useState(EMPTY);
  /** `version` tells one logo from another that is just as large. */
  const [{ logo, version }, setLogo] = useState<{ logo: Blob | null; version: number }>({ logo: null, version: 0 });
  const [part, setPart] = useState<Part>("document");
  const [keep, setKeep] = useState(false);
  /** The program that writes PDFs is large, so it only comes when somebody begins. */
  const [begun, setBegun] = useState(false);
  const set = (patch: Partial<Invoice>) => { setInvoice((now) => ({ ...now, ...patch })); setUnsaved(true); setBegun(true); };
  // After the page is there, since the one that is saved with the site knows neither the day nor what is kept here.
  useEffect(() => {
    const saved = savedBusiness();
    setInvoice((now) => ({ ...now, date: now.date ?? today(), ...saved }));
    setKeep(!!saved);
    return () => setUnsaved(false);
  }, []);
  // The only text that can be typed before this runs.
  const numberPlace = useRef<HTMLDivElement>(null);
  useEarlyText(numberPlace, (number) => { if (number !== EMPTY.number) set({ number }); });
  const { seller, payment } = invoice;
  useEffect(() => { if (keep) keepBusiness({ seller, payment }); }, [keep, seller, payment]);

  const taxed = isTaxed(invoice);
  const { page, ...words } = t.words;
  const { made, failed } = useMade((signal) => runPdf("invoice", { invoice, words: { ...words, page }, logo }, { signal }), JSON.stringify(invoice) + version, { active: begun });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const reason = missing(invoice);
  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      // Made now, since the preview can be a moment behind.
      const { blob } = await runPdf("invoice", { invoice, words: { ...words, page }, logo });
      download(blob, `${t.words.titles[invoice.kind].toLowerCase().replace(/ /g, "-")}-${invoice.number.trim().replace(/[^\p{L}\p{N}._-]+/gu, "-")}.pdf`);
      setUnsaved(false);
    } catch (problem) {
      setError(errorCode(problem));
    } finally {
      setSaving(false);
    }
  };
  const longNumber = (taxed || invoice.kind === "supply") && !/^[A-Za-z\d/-]{0,16}$/.test(invoice.number.trim());
  const registered = taxed || invoice.kind === "supply";

  const parts: Record<Part, ReactNode> = {
    document: (
      <>
        <ChoiceList label={t.kind} value={invoice.kind} options={choicesOf(t.kinds)} onChange={(kind) => set({ kind })} />
        {invoice.kind === "receipt" && <Switch label={t.withTax} checked={invoice.withTax} onCheckedChange={(withTax) => set({ withTax })} />}
        <div ref={numberPlace}><Textbox fullWidth label={t.number} value={invoice.number} autoComplete="off" spellCheck={false} {...(longNumber ? { status: "warning" as const, helperText: t.longNumber } : {})} onValueChange={(number) => set({ number })} /></div>
        <Pair>
          <DateField fullWidth size="sm" label={t.date} value={invoice.date} locale="en-IN" onValueChange={(date) => set({ date })} />
          {invoice.kind === "receipt"
            ? <Textbox fullWidth size="sm" label={t.method} placeholder={t.methodExample} value={invoice.method} autoComplete="off" onValueChange={(method) => set({ method })} />
            : <DateField fullWidth size="sm" label={t.due} value={invoice.due} locale="en-IN" onValueChange={(due) => set({ due })} />}
        </Pair>
        {invoice.kind !== "receipt" && <ChoiceList label={t.copyFor} value={invoice.copy} options={choicesOf<string>(t.copies)} onChange={(copy) => set({ copy })} />}
        <Switch label={t.round} checked={invoice.round} onCheckedChange={(round) => set({ round })} />
      </>
    ),
    from: (
      <>
        <PartyFields name={t.sellerName} party={seller} registered={registered} onParty={(next) => set({ seller: next })} />
        <Switch label={t.keep} checked={keep} {...(keep ? { helperText: t.kept } : {})} onCheckedChange={(next) => { setKeep(next); if (!next) keepBusiness(null); }} />
        <PictureUpload prompt={t.logo} onPicture={(picture) => { setLogo((now) => ({ logo: picture, version: now.version + 1 })); setUnsaved(true); }} />
      </>
    ),
    to: (
      <>
        <PartyFields name={t.name} party={invoice.buyer} registered={registered} onParty={(buyer) => set({ buyer })} />
        {taxed && <ChoiceList<StateCode | ""> label={t.place} value={invoice.place} options={[{ value: "", label: t.placeUsual }, ...PLACES]} onChange={(place) => set({ place })} />}
      </>
    ),
    items: (
      <>
        {invoice.lines.map((line, i) => (
          <LineFields key={i} n={i + 1} line={line} taxed={taxed} registered={registered} onLine={(next) => set({ lines: invoice.lines.map((each, k) => (k === i ? next : each)) })}
            {...(invoice.lines.length > 1 ? { onRemove: () => set({ lines: invoice.lines.filter((_, k) => k !== i) }) } : {})} />
        ))}
        <Button startIcon={<Add />} disabled={invoice.lines.length >= MOST} onClick={() => set({ lines: [...invoice.lines, { ...LINE, rate: invoice.lines.at(-1)!.rate, unit: invoice.lines.at(-1)!.unit }] })}>{t.add}</Button>
        {taxed && <Text size="sm" tone="muted">{t.rates}</Text>}
      </>
    ),
    more: (
      <>
        <Textbox multiline fullWidth rows={2} className="long-field" label={t.delivery} value={invoice.delivery} autoComplete="off" onValueChange={(delivery) => set({ delivery })} />
        {invoice.kind !== "receipt" && <Textbox multiline fullWidth rows={3} className="long-field" label={t.payment} placeholder={t.paymentExample} value={payment} autoComplete="off" onValueChange={(next) => set({ payment: next })} />}
        <Textbox multiline fullWidth rows={3} className="long-field" label={t.notes} value={invoice.notes} onValueChange={(notes) => set({ notes })} />
        {taxed && <Switch label={t.reverse} checked={invoice.reverse} onCheckedChange={(reverse) => set({ reverse })} />}
        {registered && <Text size="sm" tone="muted">{t.check}</Text>}
      </>
    ),
  };
  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <div className="workspace solo invoice" onFocus={() => setBegun(true)} onPointerDown={() => setBegun(true)}>
        <div className="stage">
          {made?.pictures && <Alert size="sm" tone="info">{t.pictures}</Alert>}
          {failed ? <Alert tone="danger">{T.preview.failed}</Alert> : made ? <Pages pages={made.pages} logo={logo} /> : <StageNote {...(begun ? { busy: true, title: T.run.working } : { media: tool.icon, title: t.empty })} />}
        </div>
        <Tile as="aside" className="panel" maxHeight="100%" aria-label={tool.name} footer={
          <Stack spacing={1} className="run">
            {error && <Alert size="sm" tone="danger" title={T.run.failed}>{T.errors[error]}</Alert>}
            {reason && <Text id="why-not" size="sm" tone="muted">{reason}</Text>}
            <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Download />} loading={saving} disabled={reason !== null} {...(reason ? { "aria-describedby": "why-not" } : {})} onClick={() => void save()}>{t.save}</Button>
          </Stack>
        }>
          <div className="options">
            <ChoiceButtons size="sm" label={t.part} value={part} options={choicesOf(t.parts)} onChange={setPart} />
            {parts[part]}
          </div>
        </Tile>
      </div>
    </div>
  );
}

function PartyFields({ name, party, registered, onParty }: { name: string; party: Party; registered: boolean; onParty(party: Party): void }) {
  const gstin = (text: string) => {
    const next = text.toUpperCase().replace(/\s/g, "");
    onParty({ ...party, gstin: next, state: stateOf(next) ?? party.state });
  };
  return (
    <>
      <Textbox fullWidth label={name} value={party.name} autoComplete="off" onValueChange={(next) => onParty({ ...party, name: next })} />
      <Textbox multiline fullWidth rows={2} className="long-field" label={t.address} value={party.address} autoComplete="off" onValueChange={(address) => onParty({ ...party, address })} />
      {registered && <Textbox fullWidth label={t.gstin} value={party.gstin} autoComplete="off" autoCapitalize="characters" spellCheck={false} {...(party.gstin && !isGstin(party.gstin) ? { status: "warning" as const, helperText: t.wrongGstin } : {})} onValueChange={gstin} />}
      <ChoiceList<StateCode | ""> label={t.state} value={party.state} options={[{ value: "", label: t.noState }, ...PLACES]} onChange={(state) => onParty({ ...party, state })} />
      <Textbox fullWidth label={t.contact} value={party.contact} autoComplete="off" onValueChange={(contact) => onParty({ ...party, contact })} />
    </>
  );
}

interface LineProps {
  n: number;
  line: InvoiceLine;
  taxed: boolean;
  registered: boolean;
  onLine(line: InvoiceLine): void;
  onRemove?(): void;
}
function LineFields({ n, line, taxed, registered, onLine, onRemove }: LineProps) {
  const field = (key: keyof InvoiceLine, label: string) => <Textbox fullWidth size="sm" label={label} value={line[key]} autoComplete="off" onValueChange={(value) => onLine({ ...line, [key]: value })} />;
  const amount = (key: "quantity" | "price" | "discount" | "rate", label: string, places: number, most = Infinity) => {
    const value = parseNumber(line[key], places);
    const wrong = line[key].trim() !== "" && (value === null || Number(value) > most);
    return <Textbox fullWidth size="sm" label={label} inputMode="decimal" value={line[key]} autoComplete="off" invalid={wrong} {...(wrong ? { helperText: t.wrongNumber } : {})} onValueChange={(next) => onLine({ ...line, [key]: next })} />;
  };
  return (
    <section className="invoice-item" aria-label={t.item(n)}>
      <header>
        <Text as="h3" size="sm" weight="semibold">{t.item(n)}</Text>
        {onRemove && <IconButton size="sm" aria-label={t.remove(n)} onClick={onRemove}><DeleteOutlined /></IconButton>}
      </header>
      {field("text", t.text)}
      <div className="invoice-three">{amount("quantity", t.quantity, 3)}{field("unit", t.unit)}{amount("price", t.price, 2)}</div>
      <div className="invoice-three">{registered && field("code", t.code)}{amount("discount", t.discount, 3, 100_000)}{taxed && amount("rate", t.rate, 3, 100_000)}</div>
    </section>
  );
}
