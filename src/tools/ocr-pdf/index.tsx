import { Text } from "uireload/components/text";
import { ChoiceList, ChoiceRadios, choicesOf } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { PictureView } from "../../components/image/Preview";
import { PdfViewer } from "../../components/pdf/PdfViewer";
import { pdfOut } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { LANGUAGES, type Language } from "../../engines/ocr/languages";
import { MIME } from "../../lib/fileType";
import { outName } from "../../lib/names";
import { formatPages } from "../../lib/pageRanges";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";
import { readFile } from "./read";

const t = TOOL.ocr;
const NONE = "none";
const DEFAULTS: { language: Language; second: Language | typeof NONE; output: "pdf" | "txt" } = { language: "eng", second: NONE, output: "pdf" };
const languages = choicesOf(LANGUAGES);

export default function OcrPdf({ tool }: ToolProps) {
  const [{ language, second, output }, set] = useSettings(tool.id, DEFAULTS);
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      settings={[language, second, output]}
      stage={({ active: { work, pdf, image } }) => (pdf
        ? <PdfViewer key={work.id} file={work.file} sizes={pdf.sizes} />
        : <PictureView key={work.id} blob={image!.preview} name={work.name} />)}
      options={() => (
        <>
          <ChoiceList label={t.language} value={language} options={languages} onChange={(next) => set({ language: next, ...(next === second ? { second: NONE } : {}) })} />
          <ChoiceList label={t.second} value={second} onChange={(next) => set({ second: next })}
            options={[{ value: NONE, label: t.noSecond }, ...languages.filter(({ value }) => value !== language)]} />
          <ChoiceRadios label={t.output} value={output} options={choicesOf(t.outputs)} onChange={(next) => set({ output: next })} />
          <Text size="sm" tone="muted">{t.hint}</Text>
        </>
      )}
      each={async (entry, run) => {
        const { file, pages, text, skipped, unsure } = await readFile(entry, second === NONE ? [language] : [language, second], run);
        const notes = [
          ...(text ? [] : [t.nothing]),
          ...(skipped ? [pages.length ? t.skipped(skipped) : t.allText] : []),
          ...(unsure.length ? [t.unsure(formatPages(unsure))] : []),
        ];
        if (output === "txt") return [{ name: outName(entry.work.name, "", "txt"), blob: new Blob([text], { type: MIME.txt }), kind: "txt", notes }];
        const blob = pages.some(({ words }) => words.length) ? await runPdf("textLayer", { file, pages }, { signal: run.signal }) : file;
        return [{ ...pdfOut(entry, "searchable", blob), notes }];
      }}
    />
  );
}
