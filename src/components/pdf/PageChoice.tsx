import { useEffect, useState } from "react";
import { Button } from "uireload/components/button";
import { Textbox } from "uireload/components/textbox";
import { countTo } from "../../lib/lists";
import { formatPages, parsePages } from "../../lib/pageRanges";
import { T } from "../../text/en";

interface Props {
  count: number;
  selected: ReadonlySet<number>;
  onSelect(selected: Set<number>): void;
}

/** The chosen pages as text, in step with the grid. */
export function PageRangeField({ count, selected, onSelect }: Props) {
  const [text, setText] = useState(formatPages(selected));
  const pages = text.trim() ? parsePages(text, count) : [];
  useEffect(() => {
    setText((now) => {
      const parsed = now.trim() ? parsePages(now, count) : [];
      const same = parsed && parsed.length === selected.size && parsed.every((page) => selected.has(page));
      return same ? now : formatPages(selected);
    });
  }, [selected, count]);
  return (
    <Textbox fullWidth label={T.pages.range} value={text} inputMode="text" placeholder="2, 5-8" autoComplete="off"
      invalid={!pages} helperText={pages ? T.pages.rangeHelp : T.pages.rangeWrong(count)}
      onValueChange={(value) => {
        setText(value);
        const next = value.trim() ? parsePages(value, count) : [];
        if (next) onSelect(new Set(next));
      }} />
  );
}

export function SelectButtons({ count, onSelect }: Omit<Props, "selected">) {
  return (
    <>
      <Button size="sm" onClick={() => onSelect(new Set(countTo(count)))}>{T.pages.selectAll}</Button>
      <Button size="sm" onClick={() => onSelect(new Set())}>{T.pages.selectNone}</Button>
    </>
  );
}
