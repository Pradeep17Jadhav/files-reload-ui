import { useState } from "react";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { BoxButtons } from "../../components/BoxButtons";
import { ChoiceList, choicesOf } from "../../components/fields";
import { PageBoxes, type PageBox } from "../../components/pdf/PageBoxes";
import { PdfTool } from "../../components/pdf/PdfTool";
import { usePageBoxes } from "../../components/pdf/usePageBoxes";
import type { PdfEntry } from "../../components/workspace/entries";
import type { NewField } from "../../engines/pdf/types";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.createForm;
type Field = PageBox & NewField;
type Kind = NewField["type"];

/** Width and height of a new field, in points. */
const SIZES: Record<Kind, [number, number]> = { text: [200, 24], long: [260, 80], check: [16, 16], choice: [200, 24] };

/** "Text 2", when "Text 1" is taken. */
function freeName(type: Kind, fields: readonly Field[]): string {
  for (let n = 1; ; n++) {
    const name = `${t.names[type]} ${n}`;
    if (!fields.some((field) => field.name === name)) return name;
  }
}

export default function CreatePdfForm({ tool }: ToolProps) {
  const fields = usePageBoxes<Field>();
  const [type, setType] = useState<Kind>("text");

  const fresh = (all: readonly Field[]) => ({ type, name: freeName(type, all), options: [], required: false });
  /** Boxes drawn on the page know nothing but their place. */
  const setBoxes = (entry: PdfEntry, boxes: PageBox[]) => fields.set(entry, boxes.map((box): Field => ({ ...fresh(boxes.filter((other): other is Field => "type" in other)), ...box })));
  const add = (entry: PdfEntry, x: number, y: number) => {
    const page = fields.pageOf(entry);
    const size = entry.pdf.sizes[page]!;
    const [width, height] = [Math.min(0.9, SIZES[type][0] / size.width), Math.min(0.9, SIZES[type][1] / size.height)];
    fields.add(entry, { ...fresh(fields.of(entry)), page, x: Math.min(1 - width, x), y: Math.min(1 - height, y), width, height });
  };

  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={fields.all}
      blocked={({ active }) => {
        const all = fields.of(active);
        return !all.length ? t.none : all.some((field) => field.type === "choice" && !field.options.length) ? t.noChoices : null;
      }}
      stage={({ active }) => (
        <PageBoxes draw look="outline" {...fields.onPages(active)} onBoxes={(boxes) => setBoxes(active, boxes)} onTap={(x, y) => add(active, x, y)}>
          {(box) => <span className="field-name" data-type={(box as Field).type}>{(box as Field).type === "check" ? "✓" : (box as Field).name}</span>}
        </PageBoxes>
      )}
      options={({ active }) => {
        const all = fields.of(active);
        const chosen = fields.chosen(active);
        const change = (patch: Partial<NewField>) => fields.set(active, all.map((field) => (field === chosen ? { ...field, ...patch } : field)));
        // Below the last field, since most forms go downwards.
        const last = all.filter((field) => field.page === fields.pageOf(active)).at(-1);
        return (
          <>
            <Text size="sm" tone="muted">{t.hint}</Text>
            <ChoiceList label={t.kind} value={type} options={choicesOf(t.kinds)} onChange={setType} />
            <BoxButtons {...fields.editing(active)} addLabel={t.add}
              onAdd={() => add(active, last?.x ?? 0.1, last ? last.y + last.height + 0.015 : 0.15)} />
            {chosen && (
              <>
                <Textbox fullWidth size="sm" autoComplete="off" label={t.name} helperText={t.nameHelp} value={chosen.name} onValueChange={(name) => change({ name })} />
                {chosen.type === "choice" && (
                  <Textbox key={chosen.id} fullWidth size="sm" multiline minRows={3} maxRows={8} autoComplete="off" label={t.choices} helperText={t.choicesHelp} defaultValue={chosen.options.join("\n")}
                    onValueChange={(text) => change({ options: [...new Set(text.split("\n").map((line) => line.trim()).filter(Boolean))] })} />
                )}
                <Switch label={t.required} checked={chosen.required} onCheckedChange={(required) => change({ required })} />
              </>
            )}
          </>
        );
      }}
      make={(entry, run) => runPdf("createForm", { file: entry.work.file, fields: fields.areas(entry) }, run)}
      suffix="form"
    />
  );
}
