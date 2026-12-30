import { useState } from "react";
import { Switch } from "uireload/components/switch";
import { PageRangeField, SelectButtons } from "../../components/pdf/PageChoice";
import { SelectGrid } from "../../components/pdf/PageGrid";
import { Workspace } from "../../components/workspace/Workspace";
import { outName, padNumber } from "../../lib/names";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../shared";

const t = T.tool.extract;

export default function ExtractPages({ tool }: ToolProps) {
  const [chosen, setChosen] = useState<{ id: string; pages: Set<number> }>({ id: "", pages: new Set() });
  const [separate, setSeparate] = useState(false);
  const pagesOf = (id: string) => (chosen.id === id ? chosen.pages : new Set<number>());
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={`${[...chosen.pages].join()}|${separate}`}
      blocked={({ active }) => (pagesOf(active!.work.id).size ? null : t.none)}
      stage={({ active }) => {
        const { work, pdf } = active!;
        const select = (pages: Set<number>) => setChosen({ id: work.id, pages });
        return <SelectGrid file={work.file} sizes={pdf!.sizes} selected={pagesOf(work.id)} onSelect={select}
          toolbar={<SelectButtons count={pdf!.pages} onSelect={select} />} />;
      }}
      options={({ active }) => (
        <>
          <PageRangeField key={active!.work.id} count={active!.pdf!.pages} selected={pagesOf(active!.work.id)}
            onSelect={(pages) => setChosen({ id: active!.work.id, pages })} />
          <Switch label={t.separate} checked={separate} onCheckedChange={setSeparate} />
        </>
      )}
      each={async ({ work, pdf }, context) => {
        const pages = [...pagesOf(work.id)].sort((a, b) => a - b);
        const groups = separate ? pages.map((page) => [page]) : [pages];
        const blobs = await runPdf<Blob[]>("split", { file: work.file, groups }, { ...context, size: work.size });
        return blobs.map((blob, i) => ({
          name: outName(work.name, separate ? `page-${padNumber(pages[i]! + 1, pdf!.pages)}` : "extracted", "pdf"), blob, kind: "pdf" as const,
        }));
      }}
    />
  );
}
