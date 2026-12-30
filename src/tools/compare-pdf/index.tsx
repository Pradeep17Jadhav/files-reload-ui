import { useEffect, useState } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { EmptyState } from "uireload/components/empty-state";
import { Loader } from "uireload/components/loader";
import { Pagination } from "uireload/components/pagination";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { PagePicture } from "../../components/pdf/PageGrid";
import { usePictures } from "../../components/pdf/usePagePicture";
import { areaStyle } from "../../components/PictureFrame";
import { useSettings } from "../../components/hooks";
import type { PdfEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import type { ComparedPair, Comparison } from "../../engines/pdf/compare";
import type { Area } from "../../lib/geometry";
import { errorCode, isAbort, type ErrorCode } from "../../lib/errors";
import { baseName } from "../../lib/names";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.comparePdf;

type State = Comparison | { error: ErrorCode } | null;
type Kind = "removed" | "added" | "looks";

const keyFor = ([older, newer]: PdfEntry[]) => `${older?.work.id}|${newer?.work.id}`;

export default function ComparePdf({ tool }: ToolProps) {
  const [{ looks }, set] = useSettings(tool.id, { looks: true });
  const [found, setFound] = useState<{ key: string; state: State }>({ key: "", state: null });
  const [shown, setShown] = useState(0);
  const comparisonOf = (ready: PdfEntry[]): Comparison | null => (found.key === keyFor(ready) && found.state && "pairs" in found.state ? found.state : null);
  const marksOf = (pair: ComparedPair): ComparedPair => (looks ? pair : { ...pair, looks: [] });
  const isChanged = (pair: ComparedPair) => {
    const { older, newer, removed, added, looks: other } = marksOf(pair);
    return older === null || newer === null || removed.length + added.length + other.length > 0;
  };
  const changedIn = ({ pairs }: Comparison) => pairs.flatMap((pair, i) => (isChanged(pair) ? [i] : []));

  return (
    <Workspace<PdfEntry>
      tool={tool}
      runLabel={t.run}
      reorder
      minFiles={2}
      settings={looks}
      blocked={({ ready }) => {
        if (ready.length > 2) return t.two;
        const comparison = comparisonOf(ready);
        return comparison ? (changedIn(comparison).length ? null : t.same) : t.comparing;
      }}
      stage={({ ready }) => {
        const [older, newer] = ready;
        if (!older || !newer) return <EmptyState className="stage-empty" title={t.another} description={t.anotherHelp} />;
        const comparison = comparisonOf(ready);
        const key = keyFor(ready);
        return (
          <>
            <Comparer key={key} older={older} newer={newer} done={found.key === key && found.state !== null}
              onDone={(state) => {
                setFound({ key, state });
                setShown("pairs" in state ? Math.max(0, state.pairs.findIndex(isChanged)) : 0);
              }} />
            {found.key === key && found.state && "error" in found.state && <Alert tone="danger" size="sm">{T.errors[found.state.error]}</Alert>}
            {comparison && <Pair key={`${key} pages`} older={older} newer={newer} pairs={comparison.pairs.map(marksOf)} shown={shown} onShow={setShown} />}
          </>
        );
      }}
      options={({ ready }) => {
        const comparison = comparisonOf(ready);
        const changed = comparison ? changedIn(comparison) : [];
        const next = changed.find((i) => i > shown) ?? changed[0];
        return (
          <>
            <Text size="sm" tone="muted">{t.order}</Text>
            {comparison && (
              <Alert size="sm" tone={changed.length ? "info" : "success"}>
                {changed.length ? t.found(changed.length, comparison.words.removed, comparison.words.added) : t.same}
              </Alert>
            )}
            <Switch label={t.looks} helperText={t.looksHelp} checked={looks} onCheckedChange={(on) => set({ looks: on })} />
            {changed.length > 1 && <Button size="sm" onClick={() => setShown(next!)}>{t.next}</Button>}
            <ul className="legend">
              {(["removed", "added", ...(looks ? ["looks"] : [])] as Kind[]).map((kind) => <li key={kind}><span className="change" data-kind={kind} />{t.legend[kind]}</li>)}
            </ul>
          </>
        );
      }}
      all={async (entries, run) => {
        const [older, newer] = entries as [PdfEntry, PdfEntry];
        const { pairs } = comparisonOf(entries)!;
        const titles: [string, string] = [older.work.name, newer.work.name];
        const blob = await runPdf("compareReport", { file: older.work.file, other: newer.work.file, pairs: pairs.map(marksOf).filter(isChanged), words: { titles, legend: t.legend } }, run);
        return [{ name: `${baseName(newer.work.name)}-${t.name}.pdf`, blob, kind: "pdf" }];
      }}
    />
  );
}

interface ComparerProps {
  older: PdfEntry;
  newer: PdfEntry;
  done: boolean;
  onDone(state: Comparison | { error: ErrorCode }): void;
}

/** Compares the two files once, and shows how far it is. */
function Comparer({ older, newer, done, onDone }: ComparerProps) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (done) return;
    const controller = new AbortController();
    runPdf("compare", { file: older.work.file, other: newer.work.file }, { signal: controller.signal, onProgress: setProgress })
      .then(onDone, (error: unknown) => { if (!isAbort(error)) onDone({ error: errorCode(error) }); });
    return () => controller.abort();
    // A comparison belongs to its two files, which never change under the same key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return done ? null : <EmptyState className="stage-empty" title={t.comparing} media={<Loader striped label={t.comparing} {...(progress > 0 ? { value: Math.round(progress * 100) } : {})} />} />;
}

interface PairProps {
  older: PdfEntry;
  newer: PdfEntry;
  pairs: ComparedPair[];
  shown: number;
  onShow(index: number): void;
}

/** The same page of both files beside each other. */
function Pair({ older, newer, pairs, shown, onShow }: PairProps) {
  const pictures = [usePictures(older.work.file), usePictures(newer.work.file)];
  const pair = pairs[shown]!;
  const sides = [
    { entry: older, page: pair.older, title: t.older, missing: t.notInOlder, marks: { removed: pair.removed, looks: pair.looks } },
    { entry: newer, page: pair.newer, title: t.newer, missing: t.notInNewer, marks: { added: pair.added, looks: pair.looks } },
  ];
  return (
    <figure className="preview">
      <div className="two-pages">
        {sides.map(({ entry, page, title, missing, marks }, side) => (
          <section key={title} aria-label={title}>
            <Text size="sm" weight="semibold">{title}{page !== null && `, ${T.pages.page(page + 1)}`}</Text>
            <div className="preview-box paper">
              {page === null ? <Text size="sm" tone="muted">{missing}</Text> : (
                <PagePicture key={page} pictures={pictures[side]!} page={page} size={entry.pdf.sizes[page]!} width={900} label={`${title}, ${T.pages.page(page + 1)}`}>
                  {(Object.entries(marks) as [Kind, Area[]][]).flatMap(([kind, areas]) => areas.map((area, i) => <span key={`${kind}${i}`} className="change" data-kind={kind} style={areaStyle(area)} />))}
                </PagePicture>
              )}
            </div>
          </section>
        ))}
      </div>
      {pairs.length > 1 && (
        <Stack as="figcaption" direction="row" justifyContent="center">
          <Pagination size="sm" layout="compact" pageCount={pairs.length} page={shown} onPageChange={onShow} />
        </Stack>
      )}
    </figure>
  );
}
