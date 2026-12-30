import { useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Callout } from "uireload/components/callout";
import { SearchField } from "uireload/components/search-field";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { BoxButtons } from "../../components/BoxButtons";
import { areasOf, newBoxId } from "../../components/BoxEditor";
import { useFileState, useRestart } from "../../components/hooks";
import { PageBoxes, type PageBox } from "../../components/pdf/PageBoxes";
import { PdfTool } from "../../components/pdf/PdfTool";
import { pdfOut, type PdfEntry } from "../../components/workspace/entries";
import type { PageArea } from "../../engines/pdf/types";
import { isAbort } from "../../lib/errors";
import { countTo } from "../../lib/lists";
import { formatPages } from "../../lib/pageRanges";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.redact;

/** A little larger than the letters, since some reach over their line. */
function around({ page, x, y, width, height }: PageArea, { pdf }: PdfEntry): PageBox {
  const size = pdf.sizes[page]!;
  const side = 1.5 / size.width;
  const over = height * 0.15 + 1 / size.height;
  const [left, top] = [Math.max(0, x - side), Math.max(0, y - over)];
  return { id: newBoxId(), page, x: left, y: top, width: Math.min(1, x + width + side) - left, height: Math.min(1, y + height + over) - top };
}

export default function RedactPdf({ tool }: ToolProps) {
  const boxes = useFileState<PageBox[]>(() => []);
  const page = useFileState<number>(() => 0);
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={boxes.all}
      blocked={({ active }) => (boxes.of(active).length ? null : t.none)}
      stage={({ active }) => (
        <PageBoxes entry={active} draw look="cover" page={page.of(active)} onPage={(next) => page.set(active, next)}
          boxes={boxes.of(active)} onBoxes={(next) => boxes.set(active, next)} selected={selected} onSelect={setSelected} />
      )}
      options={({ active }) => {
        const now = boxes.of(active);
        const { pages: count } = active.pdf;
        return (
          <>
            <Text size="sm" tone="muted">{t.hint}</Text>
            <FindWords key={active.work.id} entry={active} onFound={(found) => {
              boxes.set(active, (before) => [...before, ...found]);
              if (found[0]) page.set(active, found[0].page);
            }} />
            <BoxButtons boxes={now} selected={selected} onSelect={setSelected} onBoxes={(next) => boxes.set(active, next)}
              onAdd={() => {
                const id = newBoxId();
                boxes.set(active, [...now, { id, page: page.of(active), x: 0.35, y: 0.45, width: 0.3, height: 0.05 }]);
                setSelected(id);
              }}
              onEveryPage={count > 1 ? (box) => boxes.set(active, [...now, ...countTo(count).filter((at) => at !== box.page).map((at) => ({ ...box, id: newBoxId(), page: at }))]) : undefined} />
            {now.length > 0 && <Text size="sm" role="status">{t.count(now.length, formatPages(now.map((box) => box.page)))}</Text>}
            <Callout tone="warning">{t.warning}</Callout>
          </>
        );
      }}
      each={async (entry, run) => {
        const file = await runPdf("redact", { file: entry.work.file, areas: areasOf(boxes.of(entry)) }, run);
        return [{ ...pdfOut(entry, "redacted", file), notes: [t.check] }];
      }}
    />
  );
}

/** Puts a box over every place with some words. */
function FindWords({ entry, onFound }: { entry: PdfEntry; onFound(boxes: PageBox[]): void }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"busy" | "failed" | { found: number } | null>(null);
  const restart = useRestart();
  const find = async () => {
    if (!text.trim()) return;
    setState("busy");
    try {
      const places = await runPdf("find", { file: entry.work.file, text: text.trim() }, { signal: restart() });
      onFound(places.map((place) => around(place, entry)));
      setState({ found: places.length });
    } catch (error) {
      if (!isAbort(error)) setState("failed");
    }
  };
  return (
    <>
      <form onSubmit={(event) => { event.preventDefault(); void find(); }}>
        <Stack direction="row" spacing={1} alignItems="end">
          <SearchField fullWidth label={t.find} placeholder={t.findPlaceholder} value={text} onValueChange={(next) => { setText(next); setState(null); }} />
          <Button type="submit" className="keep-width" loading={state === "busy"} disabled={!text.trim()}>{t.mark}</Button>
        </Stack>
      </form>
      {state === "failed" && <Alert size="sm" tone="danger">{T.errors.internal}</Alert>}
      {state && typeof state === "object" && <Alert size="sm" tone={state.found ? "success" : "warning"}>{state.found ? t.found(state.found) : t.notFound}</Alert>}
    </>
  );
}
