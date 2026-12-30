import { useState } from "react";
import { PageRangeField, SelectButtons } from "../../components/pdf/PageChoice";
import { SelectGrid } from "../../components/pdf/PageGrid";
import { Workspace } from "../../components/workspace/Workspace";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

const t = T.tool.remove;

export default function RemovePages({ tool }: ToolProps) {
  const [chosen, setChosen] = useState<{ id: string; pages: Set<number> }>({ id: "", pages: new Set() });
  // Another file starts with nothing chosen.
  const pagesOf = (id: string) => (chosen.id === id ? chosen.pages : new Set<number>());
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={[...chosen.pages].join()}
      blocked={({ active }) => {
        const { size } = pagesOf(active!.work.id);
        return size === 0 ? t.none : size === active!.pdf!.pages ? t.all : null;
      }}
      stage={({ active }) => {
        const { work, pdf } = active!;
        const select = (pages: Set<number>) => setChosen({ id: work.id, pages });
        return <SelectGrid removing file={work.file} sizes={pdf!.sizes} selected={pagesOf(work.id)} onSelect={select}
          toolbar={<SelectButtons count={pdf!.pages} onSelect={select} />} />;
      }}
      options={({ active }) => (
        <PageRangeField key={active!.work.id} count={active!.pdf!.pages} selected={pagesOf(active!.work.id)}
          onSelect={(pages) => setChosen({ id: active!.work.id, pages })} />
      )}
      each={async (entry, context) => {
        const gone = pagesOf(entry.work.id);
        const keep = entry.pdf!.sizes.map((_, page) => page).filter((page) => !gone.has(page));
        const [blob] = await runPdf<Blob[]>("split", { file: entry.work.file, groups: [keep] }, { ...context, size: entry.work.size });
        return [pdfOut(entry, "pages-removed", blob!)];
      }}
    />
  );
}
