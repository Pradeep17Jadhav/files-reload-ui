import { useState } from "react";
import { announce } from "uireload";
import { Button } from "uireload/components/button";
import { IconButton } from "uireload/components/icon-button";
import { NumberField } from "uireload/components/number-field";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Toolbar } from "uireload/components/toolbar";
import Add from "uireload/icons/Add";
import ArrowLeft from "uireload/icons/ArrowLeft";
import ArrowRight from "uireload/icons/ArrowRight";
import DeleteOutlined from "uireload/icons/DeleteOutlined";
import Redo from "uireload/icons/Redo";
import Undo from "uireload/icons/Undo";
import { PageTile, usePictures } from "../../components/pdf/PageGrid";
import { PageSizeFields } from "../../components/pdf/PageSizeFields";
import { Workspace, type Entry } from "../../components/workspace/Workspace";
import type { PageResize, PageSize, PlannedPage } from "../../engines/pdf/types";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

interface Item extends PlannedPage {
  key: number;
  size: PageSize;
  /** Another size for the page, lying the way it did before it was turned. */
  resize?: PageSize | undefined;
}

let nextKey = 1;
const startOf = (sizes: PageSize[]): Item[] => sizes.map((size, page) => ({ key: nextKey++, page, turn: 0, size }));

const swap = ({ width, height }: PageSize): PageSize => ({ width: height, height: width });
/** Between the page as it was and the page as it is seen after its turn. */
const turned = (size: PageSize, turn: number): PageSize => (turn % 180 ? swap(size) : size);

/** Takes the chosen items out and puts them back together, before the item that is at `to` now. */
export function moveItems<T>(items: readonly T[], chosen: (item: T) => boolean, to: number): T[] {
  const before = items.slice(0, to).filter((item) => !chosen(item));
  const after = items.slice(to).filter((item) => !chosen(item));
  return [...before, ...items.filter(chosen), ...after];
}

export default function OrganizePdf({ tool }: ToolProps) {
  const [plan, setPlan] = useState<{ id: string; items: Item[] }>({ id: "", items: [] });
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const itemsOf = (entry: Entry): Item[] => {
    if (plan.id === entry.work.id) return plan.items;
    const items = startOf(entry.pdf!.sizes);
    // Set while drawing, which React allows for state of the same component, but this runs in a child's callback.
    queueMicrotask(() => {
      setPlan((now) => (now.id === entry.work.id ? now : { id: entry.work.id, items }));
      setChosen(new Set());
    });
    return items;
  };
  return (
    <Workspace
      tool={tool}
      runLabel={T.tool.organize.run}
      optionsKey={JSON.stringify(plan.items.map(({ page, turn, resize }) => [page, turn, resize]))}
      blocked={({ active }) => (itemsOf(active!).length ? null : T.tool.organize.empty)}
      stage={({ active }) => (
        <Organizer key={active!.work.id} entry={active!} items={itemsOf(active!)} chosen={chosen} onChoose={setChosen}
          onItems={(items) => setPlan({ id: active!.work.id, items })} />
      )}
      options={({ active }) => {
        const items = itemsOf(active!);
        const some = items.filter((item) => chosen.has(item.key));
        const first = some[0];
        const resize = (all: boolean, size: PageSize | null) => setPlan({
          id: active!.work.id,
          items: items.map((item) => (all || chosen.has(item.key) ? { ...item, resize: size ? turned(size, item.turn) : undefined } : item)),
        });
        return (
          <>
            <Text size="sm" tone="muted">{T.pages.organizeHint}</Text>
            {first ? (
              <PageSizeFields
                title={T.pageSize.title(some.length === 1 ? nameOf(first) : T.files.pages(some.length))}
                original={turned(first.size, first.turn)}
                value={first.resize ? turned(first.resize, first.turn) : null}
                onChange={(size) => resize(false, size)}
                onAll={(size) => resize(true, size)}
              />
            ) : <Text size="sm" tone="muted">{T.pageSize.choose}</Text>}
          </>
        );
      }}
      each={async (entry, context) => {
        const items = itemsOf(entry);
        const pages = items.map(({ page, turn, size }): PlannedPage => ({ page, turn, size }));
        const resize = items.flatMap((item, page): PageResize[] => (item.resize ? [{ page, ...turned(item.resize, item.turn) }] : []));
        return [pdfOut(entry, "organized", await runPdf<Blob>("arrange", { file: entry.work.file, plan: pages, resize }, { ...context, size: entry.work.size }))];
      }}
    />
  );
}

const nameOf = (item: Item) => (item.page === null ? T.pages.blank : T.pages.page(item.page + 1));

interface OrganizerProps {
  entry: Entry;
  items: Item[];
  chosen: ReadonlySet<number>;
  onChoose(chosen: ReadonlySet<number>): void;
  onItems(items: Item[]): void;
}

function Organizer({ entry, items, chosen, onChoose, onItems }: OrganizerProps) {
  const pictures = usePictures(entry.work.file);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(1);
  const isChosen = (item: Item) => chosen.has(item.key);
  const turn = (by: number) => onItems(items.map((item) => (isChosen(item) ? { ...item, turn: (item.turn + by + 360) % 360 } : item)));
  const remove = () => {
    onItems(items.filter((item) => !isChosen(item)));
    onChoose(new Set());
  };
  const shift = (index: number, by: number) => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    onItems(next);
    announce(`${nameOf(item!)}: ${index + by + 1} / ${items.length}`);
  };
  const moveTo = () => {
    if (!target) return;
    // The first chosen page ends up at this number.
    const rest = items.filter((item) => !isChosen(item));
    const at = Math.min(target - 1, rest.length);
    onItems([...rest.slice(0, at), ...items.filter(isChosen), ...rest.slice(at)]);
  };
  const addBlank = () => {
    const last = items.findLastIndex(isChosen);
    const at = last < 0 ? items.length : last + 1;
    const near = items[Math.max(0, at - 1)] ?? { size: { width: 595, height: 842 }, turn: 0 };
    const size = near.turn % 180 ? { width: near.size.height, height: near.size.width } : near.size;
    onItems([...items.slice(0, at), { key: nextKey++, page: null, turn: 0, size }, ...items.slice(at)]);
  };
  const drop = (index: number) => {
    if (dragged === null) return;
    const group = chosen.has(dragged) ? isChosen : (item: Item) => item.key === dragged;
    onItems(moveItems(items, group, index));
    setDragged(null);
    setOver(null);
  };

  return (
    <section className="page-stage" aria-label={T.pages.grid}>
      <Toolbar
        size="sm"
        frame="outline"
        label={T.pages.grid}
        items={[
          { id: "all", label: T.pages.selectAll, onSelect: () => onChoose(new Set(items.map((item) => item.key))) },
          { id: "none", label: T.pages.selectNone, disabled: !chosen.size, onSelect: () => onChoose(new Set()) },
          { type: "separator" },
          { id: "left", label: T.pages.left, icon: <Undo />, showLabel: true, disabled: !chosen.size, onSelect: () => turn(-90) },
          { id: "right", label: T.pages.right, icon: <Redo />, showLabel: true, disabled: !chosen.size, onSelect: () => turn(90) },
          { id: "remove", label: T.pages.remove, icon: <DeleteOutlined />, showLabel: true, tone: "danger", disabled: !chosen.size, onSelect: remove },
          { type: "separator" },
          { id: "blank", label: T.pages.addBlank, icon: <Add />, showLabel: true, onSelect: addBlank },
          { id: "undo", label: T.pages.undo, onSelect: () => { onItems(startOf(entry.pdf!.sizes)); onChoose(new Set()); } },
        ]}
      />
      <Stack direction="row" spacing={1} alignItems="center" wrap className="grid-bar">
        <Text as="span" size="sm" tone="muted" tabularNums role="status">{T.pages.selected(chosen.size, items.length)}</Text>
        {chosen.size > 0 && (
          <>
            <NumberField size="sm" aria-label={T.pages.moveTo} controls="none" min={1} max={items.length} value={target} onValueChange={setTarget} startAdornment={T.pages.moveTo} />
            <Button size="sm" onClick={moveTo}>{T.pages.move}</Button>
          </>
        )}
      </Stack>
      <ul className="page-grid">
        {items.map((item, index) => (
          <li key={item.key} draggable data-over={over === index || undefined} data-dragged={dragged === item.key || undefined}
            onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", ""); setDragged(item.key); }}
            onDragOver={(event) => { if (dragged !== null) { event.preventDefault(); setOver(index); } }}
            onDrop={(event) => { event.preventDefault(); drop(index); }}
            onDragEnd={() => { setDragged(null); setOver(null); }}
          >
            <PageTile name={nameOf(item)} pictures={pictures} page={item.page} size={item.size} paper={item.resize} turn={item.turn} selected={isChosen(item)}
              onPress={() => {
                const next = new Set(chosen);
                if (!next.delete(item.key)) next.add(item.key);
                onChoose(next);
              }} />
            <span className="card-actions">
              <IconButton size="sm" aria-label={`${T.pages.earlier}: ${nameOf(item)}`} disabled={index === 0} onClick={() => shift(index, -1)}><ArrowLeft /></IconButton>
              <IconButton size="sm" aria-label={`${T.pages.later}: ${nameOf(item)}`} disabled={index === items.length - 1} onClick={() => shift(index, 1)}><ArrowRight /></IconButton>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
