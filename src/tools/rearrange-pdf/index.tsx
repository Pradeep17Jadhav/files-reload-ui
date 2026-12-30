import { useState } from "react";
import { Button } from "uireload/components/button";
import { NumberField } from "uireload/components/number-field";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Toolbar } from "uireload/components/toolbar";
import Add from "uireload/icons/Add";
import DeleteOutlined from "uireload/icons/DeleteOutlined";
import Redo from "uireload/icons/Redo";
import Undo from "uireload/icons/Undo";
import { useFileState } from "../../components/hooks";
import { MoveButtons } from "../../components/MoveButtons";
import { PageTile } from "../../components/pdf/PageGrid";
import { PageSizeFields } from "../../components/pdf/PageSizeFields";
import { PdfTool } from "../../components/pdf/PdfTool";
import { usePictures } from "../../components/pdf/usePagePicture";
import { Sortable } from "../../components/Sortable";
import type { Entry, PdfEntry } from "../../components/workspace/entries";
import type { PageResize, PageSize, PlannedPage } from "../../engines/pdf/types";
import { swapSides } from "../../lib/geometry";
import { moveItem } from "../../lib/lists";
import { PAPER } from "../../lib/pageSize";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.rearrange;

/** A page of the result. */
interface Item extends PlannedPage {
  key: string;
  size: PageSize;
  /** Another size for the page, lying the way it did before it was turned. */
  resize?: PageSize | undefined;
}
type Chosen = ReadonlySet<string>;

let nextBlank = 1;
const startOf = ({ pdf }: Entry): Item[] => pdf!.sizes.map((size, page) => ({ key: `page-${page}`, page, turn: 0, size }));
const nameOf = (item: Item) => (item.page === null ? T.pages.blank : T.pages.page(item.page + 1));
/** Between the page as it was and the page as it is seen after its turn. */
const turned = (size: PageSize, turn: number): PageSize => (turn % 180 ? swapSides(size) : size);

export default function RearrangePdf({ tool }: ToolProps) {
  const items = useFileState<Item[]>(startOf);
  const chosen = useFileState<Chosen>(() => new Set());
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="rearranged"
      settings={items.all}
      blocked={({ active }) => (items.of(active).length ? null : t.empty)}
      stage={({ active }) => (
        <PagePlan entry={active} items={items.of(active)} onItems={(next) => items.set(active, next)} chosen={chosen.of(active)} onChoose={(next) => chosen.set(active, next)} />
      )}
      options={({ active }) => {
        const some = items.of(active).filter((item) => chosen.of(active).has(item.key));
        const resize = (changes: (item: Item) => boolean, size: PageSize | null) =>
          items.set(active, (now) => now.map((item) => (changes(item) ? { ...item, resize: size ? turned(size, item.turn) : undefined } : item)));
        const [first] = some;
        return (
          <>
            <Text size="sm" tone="muted">{t.hint}</Text>
            {first ? (
              <PageSizeFields
                title={T.pageSize.title(some.length === 1 ? nameOf(first) : T.files.pages(some.length))}
                original={turned(first.size, first.turn)}
                value={first.resize ? turned(first.resize, first.turn) : null}
                onChange={(size) => resize((item) => some.some(({ key }) => key === item.key), size)}
                onAll={(size) => resize(() => true, size)}
              />
            ) : <Text size="sm" tone="muted">{T.pageSize.choose}</Text>}
          </>
        );
      }}
      make={(entry, run) => {
        const pages = items.of(entry);
        const resize = pages.flatMap((item, page): PageResize[] => (item.resize ? [{ page, ...turned(item.resize, item.turn) }] : []));
        return runPdf("arrange", { file: entry.work.file, plan: pages.map(({ page, turn, size }) => ({ page, turn, size })), resize }, run);
      }}
    />
  );
}

interface PlanProps {
  entry: PdfEntry;
  items: Item[];
  onItems(items: Item[]): void;
  chosen: Chosen;
  onChoose(chosen: Chosen): void;
}

/** All pages of the result, to drag, turn, delete and add to. */
function PagePlan({ entry, items, chosen, onChoose, onItems }: PlanProps) {
  const pictures = usePictures(entry.work.file);
  const isChosen = (item: Item) => chosen.has(item.key);
  const none = !chosen.size;
  const clear = () => onChoose(new Set());

  const turn = (by: number) => onItems(items.map((item) => (isChosen(item) ? { ...item, turn: (item.turn + by + 360) % 360 } : item)));
  const remove = () => {
    onItems(items.filter((item) => !isChosen(item)));
    clear();
  };
  const startOver = () => {
    onItems(startOf(entry));
    clear();
  };
  /** After the last chosen page, or at the end, and as large as the page before it. */
  const addBlank = () => {
    const last = items.findLastIndex(isChosen);
    const at = last < 0 ? items.length : last + 1;
    const near = items[Math.max(0, at - 1)];
    const size = near ? turned(near.size, near.turn) : PAPER.a4;
    onItems([...items.slice(0, at), { key: `blank-${nextBlank++}`, page: null, turn: 0, size }, ...items.slice(at)]);
  };
  /** The first chosen page ends up at this number. */
  const moveTo = (place: number) => {
    const rest = items.filter((item) => !isChosen(item));
    const at = Math.min(place - 1, rest.length);
    onItems([...rest.slice(0, at), ...items.filter(isChosen), ...rest.slice(at)]);
  };
  const toggle = ({ key }: Item) => {
    const next = new Set(chosen);
    if (!next.delete(key)) next.add(key);
    onChoose(next);
  };

  return (
    <section className="page-stage" aria-label={T.pages.grid}>
      <Toolbar
        size="sm"
        frame="outline"
        label={T.pages.grid}
        items={[
          { id: "all", label: T.pages.selectAll, onSelect: () => onChoose(new Set(items.map(({ key }) => key))) },
          { id: "none", label: T.pages.selectNone, disabled: none, onSelect: clear },
          { type: "separator" },
          { id: "left", label: T.pages.left, icon: <Undo />, showLabel: true, disabled: none, onSelect: () => turn(-90) },
          { id: "right", label: T.pages.right, icon: <Redo />, showLabel: true, disabled: none, onSelect: () => turn(90) },
          { id: "remove", label: T.pages.remove, icon: <DeleteOutlined />, showLabel: true, tone: "danger", disabled: none, onSelect: remove },
          { type: "separator" },
          { id: "blank", label: T.pages.addBlank, icon: <Add />, showLabel: true, onSelect: addBlank },
          { id: "undo", label: T.pages.undo, onSelect: startOver },
        ]}
      />
      <Stack direction="row" spacing={1} alignItems="center" wrap className="grid-bar">
        <Text as="span" size="sm" tone="muted" tabularNums role="status">{T.pages.selected(chosen.size, items.length)}</Text>
        {!none && <MoveTo max={items.length} onMove={moveTo} />}
      </Stack>
      <Sortable className="page-grid" items={items} keyOf={({ key }) => key} nameOf={nameOf} together={isChosen} onOrder={onItems}>
        {(item, index) => (
          <>
            <PageTile name={nameOf(item)} pictures={pictures} page={item.page} size={item.size} paper={item.resize} turn={item.turn} selected={isChosen(item)} onPress={() => toggle(item)} />
            <span className="card-actions" data-no-drag="">
              <MoveButtons named name={nameOf(item)} index={index} count={items.length} onMove={(to) => onItems(moveItem(items, index, to))} />
            </span>
          </>
        )}
      </Sortable>
    </section>
  );
}

function MoveTo({ max, onMove }: { max: number; onMove(place: number): void }) {
  const [place, setPlace] = useState<number | null>(1);
  return (
    <>
      <NumberField size="sm" aria-label={T.pages.moveTo} controls="none" min={1} max={max} value={place} onValueChange={setPlace} startAdornment={T.pages.moveTo} />
      <Button size="sm" onClick={() => place && onMove(place)}>{T.pages.move}</Button>
    </>
  );
}
