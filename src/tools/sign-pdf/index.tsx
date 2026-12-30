import { useEffect, useRef, useState } from "react";
import { Callout } from "uireload/components/callout";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { BoxButtons } from "../../components/BoxButtons";
import { areasOf, newBoxId } from "../../components/BoxEditor";
import { ChoiceButtons, ChoiceList, choicesOf, ColorField } from "../../components/fields";
import { useBlobUrl, useDebounced, useFileState } from "../../components/hooks";
import { PageBoxes, type PageBox } from "../../components/pdf/PageBoxes";
import { PdfTool } from "../../components/pdf/PdfTool";
import { PictureUpload } from "../../components/PictureUpload";
import { SignaturePad } from "../../components/SignaturePad";
import type { PdfEntry } from "../../components/workspace/entries";
import { pictureInk, typedInk, type Ink } from "../../lib/ink";
import { countTo } from "../../lib/lists";
import { clamp } from "../../lib/numbers";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.sign;
/** Fonts of the device, since none may come from elsewhere. */
const FONTS = {
  flowing: '"Segoe Script", "Snell Roundhand", "Bradley Hand", "Dancing Script", cursive',
  formal: '"Edwardian Script ITC", "Lucida Calligraphy", "Apple Chancery", "Snell Roundhand", cursive',
  plain: 'italic Georgia, "Times New Roman", serif',
};
/** Width of a new signature, as a part of the page. */
const WIDTH = 0.3;

/** As wide as before, and as high as the signature needs on this page. */
function fitted(box: PageBox, ink: Ink, { pdf }: PdfEntry): PageBox {
  const page = pdf.sizes[box.page]!;
  let { width } = box;
  let height = (width * page.width) / ink.ratio / page.height;
  if (height > 0.5) [width, height] = [(width * 0.5) / height, 0.5];
  return { ...box, width, height, x: Math.min(box.x, 1 - width), y: Math.min(box.y, 1 - height) };
}

export default function SignPdf({ tool }: ToolProps) {
  const [ink, setInk] = useState<Ink | null>(null);
  const page = useFileState<number>(() => 0);
  const boxes = useFileState<PageBox[]>(() => []);
  const [selected, setSelected] = useState<number | null>(null);
  const url = useBlobUrl(ink?.blob);

  /** Puts one more on the page that is shown, with its middle at a point. */
  const place = (entry: PdfEntry, x: number, y: number) => {
    if (!ink) return;
    const box = fitted({ id: newBoxId(), page: page.of(entry), x: 0, y: 0, width: WIDTH, height: 0 }, ink, entry);
    boxes.set(entry, (now) => [...now, { ...box, x: clamp(x - box.width / 2, 0, 1 - box.width), y: clamp(y - box.height / 2, 0, 1 - box.height) }]);
    setSelected(box.id);
  };
  const change = (entry: PdfEntry, next: Ink | null) => {
    setInk(next);
    if (!next) return;
    boxes.set(entry, (now) => (now.length ? now : [{ id: newBoxId(), page: page.of(entry), x: 0.62, y: 0.8, width: WIDTH, height: 0 }]).map((box) => fitted(box, next, entry)));
  };

  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="signed"
      settings={[boxes.all, ink?.blob]}
      blocked={({ active }) => (!ink ? t.none : boxes.of(active).length ? null : t.nowhere)}
      make={(entry, run) => runPdf("stamp", { file: entry.work.file, picture: ink!.blob, places: areasOf(boxes.of(entry)) }, run)}
      stage={({ active }) => (
        <PageBoxes entry={active} look="picture" ratio={ink?.ratio ?? 1} page={page.of(active)} onPage={(next) => page.set(active, next)}
          boxes={ink ? boxes.of(active) : []} onBoxes={(next) => boxes.set(active, next)} selected={selected} onSelect={setSelected}
          onTap={ink ? (x, y) => place(active, x, y) : undefined}>
          {() => url && <img src={url} alt="" draggable={false} />}
        </PageBoxes>
      )}
      options={({ active }) => {
        const { pages: count } = active.pdf;
        return (
          <>
            <InkOptions onInk={(next) => change(active, next)} />
            {ink && (
              <>
                <Text size="sm" tone="muted">{t.placeHint}</Text>
                <BoxButtons boxes={boxes.of(active)} selected={selected} onSelect={setSelected} onBoxes={(next) => boxes.set(active, next)} addLabel={t.add} onAdd={() => place(active, 0.77, 0.85)}
                  onEveryPage={count > 1 ? (chosen) => boxes.set(active, (now) => [
                    ...now.filter((box) => box.page === chosen.page),
                    ...countTo(count).filter((at) => at !== chosen.page).map((at) => fitted({ ...chosen, id: newBoxId(), page: at }, ink, active)),
                  ]) : undefined} />
              </>
            )}
            <Callout>{t.visual}</Callout>
          </>
        );
      }}
    />
  );
}

/** Ways to make a signature. Nothing of it is ever saved. */
function InkOptions({ onInk }: { onInk(ink: Ink | null): void }) {
  const [kind, setKind] = useState<"draw" | "type" | "picture">("draw");
  const [color, setColor] = useState("#1b2a6b");
  const [words, setWords] = useState("");
  const [font, setFont] = useState<keyof typeof FONTS>("flowing");
  const [picture, setPicture] = useState<Blob | null>(null);
  const [clearPaper, setClearPaper] = useState(true);
  const send = useRef(onInk);
  send.current = onInk;
  const typed = useDebounced(words, 150).trim();
  useEffect(() => {
    if (kind === "draw") return;
    let gone = false;
    const make = async () => (kind === "type" ? typed && typedInk(typed, FONTS[font], color) : picture && pictureInk(picture, clearPaper));
    make().then((ink) => ink || null, () => null).then((ink) => { if (!gone) send.current(ink); });
    return () => { gone = true; };
  }, [kind, typed, font, color, picture, clearPaper]);
  return (
    <>
      <ChoiceButtons label={t.kind} value={kind} onChange={(next) => { setKind(next); onInk(null); }}
        options={[{ value: "draw", label: t.draw }, { value: "type", label: t.type }, { value: "picture", label: t.picture }]} />
      {kind === "draw" && <SignaturePad color={color} onInk={onInk} />}
      {kind === "type" && (
        <>
          <Textbox fullWidth label={t.words} maxLength={80} autoComplete="off" value={words} onValueChange={setWords} />
          <ChoiceList label={t.style} value={font} options={choicesOf(t.styles)} onChange={setFont} />
        </>
      )}
      {kind === "picture" && (
        <>
          <PictureUpload onPicture={setPicture} />
          <Switch label={t.clearPaper} checked={clearPaper} onCheckedChange={setClearPaper} />
        </>
      )}
      {kind !== "picture" && <ColorField value={color} swatches={["#1b2a6b", "#111111", "#1d4ed8"]} onChange={setColor} />}
    </>
  );
}
