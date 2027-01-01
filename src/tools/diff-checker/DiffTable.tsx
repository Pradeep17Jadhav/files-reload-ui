import { memo, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Button } from "uireload/components/button";
import { linesOf, type Comparison } from "../../engines/text/compare";
import { piecesOf, type Ranges } from "../../engines/text/ranges";
import type { Row } from "../../engines/text/rows";
import { TOOL } from "../../text/tools";
import type { Texts } from "./Changes";

const t = TOOL.diff;
/** So many rows are drawn or left out together. */
const GROUP = 100;
/** Up to here every row is drawn, so that the search of the browser finds everything. */
const FEW = 1500;
/** The height of a row with one line, in pixels, for those that were never drawn. */
const ROW = 21;

interface Code {
  lines: readonly [string[], string[]];
  found: Comparison;
  colors: readonly Ranges[] | null;
  oneColumn: boolean;
  onOpen(fold: number): void;
}

interface Props {
  texts: Texts;
  found: Comparison;
  colors: readonly Ranges[] | null;
  rows: readonly Row[];
  oneColumn: boolean;
  /** The row to bring into view. */
  goal: number | null;
  /** Changes each time that is asked for. */
  step: number | null;
  onOpen(fold: number): void;
}

/** The rows of two texts. Of a long list, only what is near the window is drawn. */
export function DiffTable({ texts, found, colors, rows, oneColumn, goal, step, onOpen }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const open = useRef(onOpen);
  open.current = onOpen;
  const lines = useMemo(() => [linesOf(texts.before), linesOf(texts.after)] as const, [texts]);
  const code = useMemo((): Code => ({ lines, found, colors, oneColumn, onOpen: (fold) => open.current(fold) }), [lines, found, colors, oneColumn]);
  const groups = useMemo(() => Array.from({ length: Math.ceil(rows.length / GROUP) }, (_, i) => rows.slice(i * GROUP, (i + 1) * GROUP)), [rows]);
  useEffect(() => {
    if (goal !== null) box.current?.querySelector(`[data-row="${goal}"]`)?.scrollIntoView({ block: "center" });
  }, [goal, step]);
  return (
    <div ref={box} className="diff-box" tabIndex={0} role="region" aria-label={t.table}>
      <table className="diff-table" data-columns={oneColumn ? "one" : "two"}>
        <colgroup>{oneColumn ? <><col className="diff-n" /><col className="diff-n" /><col /></> : <><col className="diff-n" /><col /><col className="diff-n" /><col /></>}</colgroup>
        <thead>
          {oneColumn
            ? <tr><th scope="col" colSpan={3}>{texts.names[0]} → {texts.names[1]}</th></tr>
            : <tr>{texts.names.map((name, i) => <th key={i} scope="colgroup" colSpan={2}>{name}</th>)}</tr>}
        </thead>
        {groups.map((group, i) => {
          const first = i * GROUP;
          const inside = goal !== null && goal >= first && goal < first + GROUP;
          return <Group key={i} code={code} rows={group} first={first} always={rows.length <= FEW || inside} goal={inside ? goal : null} root={box} />;
        })}
      </table>
    </div>
  );
}

interface GroupProps {
  code: Code;
  rows: readonly Row[];
  /** The number of its first row. */
  first: number;
  always: boolean;
  goal: number | null;
  root: RefObject<HTMLDivElement | null>;
}

const Group = memo(function Group({ code, rows, first, always, goal, root }: GroupProps) {
  const body = useRef<HTMLTableSectionElement>(null);
  const height = useRef(rows.length * ROW);
  const [near, setNear] = useState(first === 0);
  useEffect(() => {
    if (always) return;
    const observer = new IntersectionObserver((entries) => {
      const { isIntersecting, boundingClientRect } = entries.at(-1)!;
      // Keeps its place when its rows go.
      if (!isIntersecting && boundingClientRect.height) height.current = boundingClientRect.height;
      setNear(isIntersecting);
    }, { root: root.current, rootMargin: "1000px 0px" });
    observer.observe(body.current!);
    return () => observer.disconnect();
  }, [always, root]);
  return (
    <tbody ref={body}>
      {always || near
        ? rows.map((row, i) => <RowView key={i} code={code} row={row} at={first + i} current={goal === first + i} />)
        : <tr aria-hidden="true"><td colSpan={code.oneColumn ? 3 : 4} style={{ height: height.current }} /></tr>}
    </tbody>
  );
});

function RowView({ code, row, at, current }: { code: Code; row: Row; at: number; current: boolean }) {
  if ("fold" in row) {
    return <tr className="diff-fold"><td colSpan={code.oneColumn ? 3 : 4}><Button size="sm" variant="ghost" onClick={() => code.onOpen(row.fold)}>{t.show(row.count)}</Button></td></tr>;
  }
  const { left, right, same } = row;
  const number = (line: number) => <td className="diff-number">{line >= 0 ? line + 1 : ""}</td>;
  return (
    <tr data-row={at} data-current={current || undefined}>
      {number(left)}
      {code.oneColumn ? <>{number(right)}<Line code={code} side={right >= 0 ? 1 : 0} line={right >= 0 ? right : left} same={same} /></>
        : <><Line code={code} side={0} line={left} same={same} />{number(right)}<Line code={code} side={1} line={right} same={same} /></>}
    </tr>
  );
}

/** One line of one text. Its pieces are always text for React, so code is shown and never run. */
function Line({ code: { lines, found, colors }, side, line, same }: { code: Code; side: 0 | 1; line: number; same: boolean }) {
  if (line < 0) return <td className="diff-none" />;
  const pieces = piecesOf(lines[side][line]!, line, colors?.[side] ?? null, same ? null : side ? found.rightChanges : found.leftChanges);
  return (
    <td className="diff-line" data-change={same ? undefined : side ? "added" : "removed"}>
      {!same && <><span className="diff-sign" aria-hidden="true">{side ? "+" : "−"}</span><span className="sr-only">{side ? t.wasAdded : t.wasRemoved}: </span></>}
      {pieces.map(({ text, color, changed, skipped }, i) => (skipped
        ? <i key={i} className="diff-skipped">{t.skipped(skipped)}</i>
        : color || changed ? <span key={i} data-color={color || undefined} data-changed={changed || undefined}>{text}</span> : text))}
    </td>
  );
}
