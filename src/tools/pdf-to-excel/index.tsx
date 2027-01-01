import { useMemo, useState } from "react";
import { Switch } from "uireload/components/switch";
import { Table, TableBody, TableCell, TableContainer, TableRow } from "uireload/components/table";
import { Text } from "uireload/components/text";
import { ChoiceButtons, ChoiceRadios } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { PdfTool } from "../../components/pdf/PdfTool";
import { PdfViewer } from "../../components/pdf/PdfViewer";
import { useFileData } from "../../components/pdf/useFileData";
import { Pager, StageFigure, StageNote } from "../../components/Stage";
import type { PdfEntry } from "../../components/workspace/entries";
import type { PageWord } from "../../engines/pdf/types";
import { AppError } from "../../lib/errors";
import { MIME } from "../../lib/fileType";
import { outName, pageSuffix } from "../../lib/names";
import { csvOf, numberIn, tableOf } from "../../lib/table";
import { xlsxOf } from "../../lib/xlsx";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.toExcel;
interface PageTable {
  page: number;
  rows: string[][];
}
/** More than this is only in the file, since a page with thousands of cells is slow. */
const SHOWN = 300;

const tablesOf = (words: PageWord[][], { pdf }: PdfEntry): PageTable[] => words.flatMap((list, page) => {
  const { width, height } = pdf.sizes[page]!;
  const rows = tableOf(list.map((word) => ({ text: word.text, x: word.x * width, y: word.y * height, width: word.width * width, height: word.height * height })));
  return rows.length ? [{ page, rows }] : [];
});

export default function PdfToExcel({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { format: "xlsx" as "xlsx" | "csv", together: false });
  const [view, setView] = useState<"table" | "page">("table");
  const data = useFileData("words");
  const isEmpty = (entry: PdfEntry) => !!data.of(entry)?.every((words) => !words.length);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={settings}
      blocked={({ ready }) => ready.map(data.problem).find(Boolean) ?? (ready.every(isEmpty) ? T.errors["no-text"] : null)}
      background={data.background}
      stage={({ active }) => {
        const words = data.of(active);
        if (view === "page" || isEmpty(active)) return <PdfViewer file={active.work.file} sizes={active.pdf.sizes} />;
        return words ? <Tables entry={active} words={words} /> : <StageNote busy title={T.preview.making} />;
      }}
      options={() => (
        <>
          <ChoiceButtons label={t.view} value={view} onChange={setView} options={[{ value: "table", label: t.table }, { value: "page", label: t.page }]} />
          <ChoiceRadios label={T.output.format} value={settings.format} onChange={(format) => set({ format })}
            options={[{ value: "xlsx", label: t.xlsx }, { value: "csv", label: t.csv }]} />
          <Switch label={t.together} checked={settings.together} onCheckedChange={(together) => set({ together })} />
          <Text size="sm" tone="muted">{t.hint}</Text>
        </>
      )}
      each={async (entry) => {
        const { work: { name }, pdf } = entry;
        const tables = tablesOf(data.of(entry)!, entry);
        if (!tables.length) throw new AppError("no-text");
        const parts = settings.together ? [{ page: null, rows: tables.flatMap(({ rows }) => rows) }] : tables;
        const notes = [t.check];
        if (settings.format === "xlsx") {
          const sheets = parts.map(({ page, rows }) => ({ name: page === null ? t.table : T.pages.page(page + 1), rows }));
          return [{ name: outName(name, "", "xlsx"), blob: xlsxOf(sheets), kind: "xlsx", notes }];
        }
        // The mark at the start tells Excel that letters such as é and अ are inside.
        return parts.map(({ page, rows }) => ({
          name: outName(name, page === null || parts.length === 1 ? "" : pageSuffix(page, pdf.pages), "csv"), blob: new Blob(["\ufeff", csvOf(rows)], { type: MIME.csv }), kind: "csv", notes,
        }));
      }}
    />
  );
}

function Tables({ entry, words }: { entry: PdfEntry; words: PageWord[][] }) {
  const tables = useMemo(() => tablesOf(words, entry), [words, entry]);
  const [at, setAt] = useState(0);
  const table = tables[at];
  if (!table) return null;
  return (
    <StageFigure caption={tables.length > 1 && <Pager count={tables.length} page={at} onPage={setAt} />}>
      <TableContainer label={T.pages.page(table.page + 1)} className="table-stage">
        <Table size="sm" bordered>
          <TableBody>
            {table.rows.slice(0, SHOWN).map((row, r) => (
              <TableRow key={r}>{row.map((cell, c) => <TableCell key={c} align={numberIn(cell) === null ? "start" : "end"}>{cell}</TableCell>)}</TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </StageFigure>
  );
}
