import { useState } from "react";
import { Button } from "uireload/components/button";
import { Callout } from "uireload/components/callout";
import { SearchField } from "uireload/components/search-field";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { BoxButtons } from "../../components/BoxButtons";
import { newBoxId } from "../../components/BoxEditor";
import { PageBoxes, type PageBox } from "../../components/pdf/PageBoxes";
import { PdfTool } from "../../components/pdf/PdfTool";
import { onOtherPages, usePageBoxes } from "../../components/pdf/usePageBoxes";
import { useSearch } from "../../components/useSearch";
import { pdfOut, type PdfEntry } from "../../components/workspace/entries";
import type { PageArea } from "../../engines/pdf/types";
import { formatPages } from "../../lib/pageRanges";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.redact;

/** A little larger than the letters, since some reach over their line. */
function around({ page, x, y, width, height }: PageArea, { pdf }: PdfEntry): PageBox {
  const size = pdf.sizes[page]!;
  const side = 1.5 / size.width;
  const over = height * 0.15 + 1 / size.height;
  const [left, top] = [Math.max(0, x - side), Math.max(0, y - over)];
  return { id: newBoxId(), page, x: left, y: top, width: Math.min(1, x + width + side) - left, height: Math.min(1, y + height + over) - top };
}

export default function RedactPdf({ tool }: ToolProps) {
  const boxes = usePageBoxes();
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      settings={boxes.all}
      blocked={({ active }) => (boxes.of(active).length ? null : t.none)}
      stage={({ active }) => <PageBoxes draw look="cover" {...boxes.onPages(active)} />}
      options={({ active }) => {
        const now = boxes.of(active);
        const { pages: count } = active.pdf;
        return (
          <>
            <Text size="sm" tone="muted">{t.hint}</Text>
            <FindWords key={active.work.id} entry={active} onFound={(found) => {
              boxes.set(active, (before) => [...before, ...found]);
              if (found[0]) boxes.showPage(active, found[0].page);
            }} />
            <BoxButtons {...boxes.editing(active)}
              onAdd={() => boxes.add(active, { page: boxes.pageOf(active), x: 0.35, y: 0.45, width: 0.3, height: 0.05 })}
              onEveryPage={count > 1 ? (box) => boxes.set(active, [...now, ...onOtherPages(box, count)]) : undefined} />
            {now.length > 0 && <Text size="sm" role="status">{t.count(now.length, formatPages(now.map((box) => box.page)))}</Text>}
            <Callout tone="warning">{t.warning}</Callout>
          </>
        );
      }}
      each={async (entry, run) => {
        const file = await runPdf("redact", { file: entry.work.file, areas: boxes.areas(entry) }, run);
        return [{ ...pdfOut(entry, "redacted", file), notes: [t.check] }];
      }}
    />
  );
}

/** Puts a box over every place with some words. */
function FindWords({ entry, onFound }: { entry: PdfEntry; onFound(boxes: PageBox[]): void }) {
  const [text, setText] = useState("");
  const search = useSearch(t);
  const words = text.trim();
  const find = () => search.start(async (run) => {
    const places = await runPdf("find", { file: entry.work.file, text: words }, run);
    onFound(places.map((place) => around(place, entry)));
    return places.length;
  });
  return (
    <>
      <form onSubmit={(event) => { event.preventDefault(); if (words) void find(); }}>
        <Stack direction="row" spacing={1} alignItems="end">
          <SearchField fullWidth label={t.find} placeholder={t.findPlaceholder} value={text} onValueChange={(next) => { setText(next); search.clear(); }} />
          <Button type="submit" className="keep-width" loading={search.busy} disabled={!words}>{t.mark}</Button>
        </Stack>
      </form>
      {search.message}
    </>
  );
}
