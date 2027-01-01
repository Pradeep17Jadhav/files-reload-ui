import { useRef, useState } from "react";
import { Alert } from "uireload/components/alert";
import { Checkbox } from "uireload/components/checkbox";
import { RadioGroup } from "uireload/components/radio-group";
import { Select } from "uireload/components/select";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { useFileState } from "../../components/hooks";
import { PdfPreview } from "../../components/pdf/PdfPreview";
import { PdfTool } from "../../components/pdf/PdfTool";
import { useFileData } from "../../components/pdf/useFileData";
import { usePagePicture } from "../../components/pdf/usePagePicture";
import { areaStyle, PictureFrame } from "../../components/PictureFrame";
import type { PdfEntry } from "../../components/workspace/entries";
import type { FormAnswers, FormField, PageSize } from "../../engines/pdf/types";
import { keyOf } from "../../lib/keyOf";
import { formatPages } from "../../lib/pageRanges";
import { pageOnScreen } from "../../lib/pageSize";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf, type PdfPictures } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import type { ToolProps } from "../registry";

const t = TOOL.fill;

export default function FillPdf({ tool }: ToolProps) {
  const form = useFileData("form");
  /** Only what a person changed. */
  const edits = useFileState<FormAnswers>(() => ({}));
  const [fixed, setFixed] = useState(false);
  /** `null` stands for the first page with a field. */
  const page = useFileState<number | null>(() => null);
  const panel = useRef<HTMLDivElement>(null);
  const answersOf = (entry: PdfEntry): FormAnswers => ({ ...Object.fromEntries((form.of(entry) ?? []).map(({ name, value }) => [name, value])), ...edits.of(entry) });
  const pageOf = (entry: PdfEntry) => page.of(entry) ?? form.of(entry)?.[0]?.places[0]?.page ?? 0;
  const set = (entry: PdfEntry, name: string, value: FormField["value"]) => edits.set(entry, (now) => ({ ...now, [name]: value }));
  const fill = (entry: PdfEntry, permanent: boolean, run: RunOptions) =>
    runPdf("fill", { file: entry.work.file, answers: answersOf(entry), fixed: permanent }, run);

  /** A click on the page goes to the field beside it, or sets it when there is nothing to type. */
  const press = (entry: PdfEntry, field: FormField, option: string | undefined) => {
    if (field.readOnly) return;
    if (field.type === "check") set(entry, field.name, !answersOf(entry)[field.name]);
    else if (field.type === "radio" && option) set(entry, field.name, option);
    const row = [...(panel.current?.children ?? [])].find((child) => (child as HTMLElement).dataset["field"] === field.name);
    row?.querySelector<HTMLElement>("input, textarea, button")?.focus();
  };

  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="filled"
      settings={[edits.all, fixed]}
      blocked={({ active }) => form.problem(active) ?? (form.of(active)?.length ? null : t.none)}
      make={(entry, run) => fill(entry, fixed, run)}
      background={form.background}
      stage={({ active }) => {
        const { sizes } = active.pdf;
        const fields = form.of(active) ?? [];
        const answers = answersOf(active);
        const changed = fields.some(({ name, value }) => keyOf(answers[name]) !== keyOf(value));
        return (
          // Never permanent here, so that the fields stay where they are.
          <PdfPreview start={{ file: active.work.file, sizes }} previewKey={keyOf(answers)} page={pageOf(active)} onPage={(next) => page.set(active, next)}
            make={changed ? async (run) => (await fill(active, false, run)).blob : null}
            work={(pictures, shown) => <FormPage pictures={pictures} page={shown} size={sizes[shown]!} fields={fields} onPress={(field, option) => press(active, field, option)} />} />
        );
      }}
      options={({ active }) => {
        const fields = form.of(active);
        if (!fields) return null;
        if (!fields.length) return <Alert size="sm" tone="info">{t.none}</Alert>;
        const answers = answersOf(active);
        const here = fields.filter(({ places }) => places.some((place) => place.page === pageOf(active)));
        const elsewhere = formatPages(fields.flatMap(({ places }) => places.map((place) => place.page)));
        return (
          <>
            <Switch label={t.fixed} helperText={t.fixedHelp} checked={fixed} onCheckedChange={setFixed} />
            <Text size="sm" tone="muted">{here.length ? t.hint : t.elsewhere(elsewhere)}</Text>
            <div ref={panel} className="options">
              {here.map((field) => (
                <div key={field.name} data-field={field.name}>
                  <Field field={field} value={answers[field.name] ?? field.value} onChange={(value) => set(active, field.name, value)} />
                </div>
              ))}
            </div>
          </>
        );
      }}
    />
  );
}

function Field({ field, value, onChange }: { field: FormField; value: FormField["value"]; onChange(value: FormField["value"]): void }) {
  const { type, label, readOnly: disabled, required, options } = field;
  const choices = options.map((option) => ({ value: option, label: option }));
  switch (type) {
    case "text":
      return <Textbox fullWidth size="sm" label={label} value={String(value)} disabled={disabled} autoComplete="off" type={field.password ? "password" : "text"}
        {...(required ? { helperText: t.required } : {})} {...(field.maxLength ? { maxLength: field.maxLength } : {})} {...(field.multiline ? { multiline: true, minRows: 2, maxRows: 6 } : {})} onValueChange={onChange} />;
    case "check": return <Checkbox label={label} checked={value === true} disabled={disabled} onCheckedChange={onChange} />;
    case "radio": return <RadioGroup clearable label={label} value={String(value) || null} disabled={disabled} options={choices} onValueChange={(next) => onChange(next ?? "")} />;
    case "choice": return <Select fullWidth clearable size="sm" label={label} value={String(value)} disabled={disabled} options={choices} onValueChange={(next: string) => onChange(next)} />;
    case "list": return <Select multiple fullWidth size="sm" label={label} value={Array.isArray(value) ? value : []} disabled={disabled} options={choices} onValueChange={(next: string[]) => onChange(next)} />;
  }
}

interface FormPageProps {
  pictures: PdfPictures | null;
  page: number;
  size: PageSize;
  fields: readonly FormField[];
  onPress(field: FormField, option: string | undefined): void;
}

function FormPage({ pictures, page, size, fields, onPress }: FormPageProps) {
  return (
    <PictureFrame src={usePagePicture(pictures, page, size)} alt={T.pages.page(page + 1)} size={pageOnScreen(size)}>
      {/* A shortcut for the mouse. The same fields are in the panel, with their names. */}
      {fields.flatMap((field) => field.places.filter((place) => place.page === page).map((place, i) => (
        <button key={`${field.name}/${i}`} type="button" className="field-spot" tabIndex={-1} aria-hidden="true" title={field.label} disabled={field.readOnly}
          style={areaStyle(place)} onClick={() => onPress(field, place.option)} />
      )))}
    </PictureFrame>
  );
}
