import { Textbox } from "uireload/components/textbox";
import { AppError } from "../../lib/errors";
import { countTo } from "../../lib/lists";
import { formatPages, parseAnyPages } from "../../lib/pageRanges";
import { T } from "../../text/en";
import { ChoiceRadios } from "../fields";
import type { PdfEntry } from "../workspace/entries";
import { SelectGrid } from "./PageGrid";

/** All pages, or some by number, for tools that take several files with different numbers of pages. */
export interface AnyPagesValue {
  mode: "all" | "some";
  text: string;
}
export const ALL_PAGES: AnyPagesValue = { mode: "all", text: "" };

/** What is wrong with the numbers, in words, or `null`. */
export const anyPagesProblem = ({ mode, text }: AnyPagesValue): string | null =>
  mode === "some" && !parseAnyPages(text, 1) ? T.pages.rangeInvalid : null;

/** The pages for one file, from 0. `null` stands for all of them. */
export function pagesOf({ mode, text }: AnyPagesValue, count: number): number[] | null {
  if (mode === "all") return null;
  const pages = parseAnyPages(text, count);
  if (!pages?.length) throw new AppError("no-pages");
  return pages;
}

interface Props {
  value: AnyPagesValue;
  onChange(value: AnyPagesValue): void;
}

export function AnyPages({ value, onChange }: Props) {
  const problem = value.text.trim() ? anyPagesProblem(value) : null;
  return (
    <>
      <ChoiceRadios look="row" label={T.pages.range} value={value.mode} onChange={(mode) => onChange({ ...value, mode })}
        options={[{ value: "all", label: T.pages.all }, { value: "some", label: T.pages.some }]} />
      {value.mode === "some" && (
        <Textbox fullWidth aria-label={T.pages.some} placeholder="2, 5-8" autoComplete="off" value={value.text} invalid={problem !== null}
          helperText={problem ?? T.pages.rangeHelp} onValueChange={(text) => onChange({ ...value, text })} />
      )}
    </>
  );
}

/** The pages to click, in step with "All pages" or the numbers typed beside them. */
export function AnyPagesGrid({ entry, value, onChange, turn = 0 }: Props & { entry: PdfEntry; turn?: number }) {
  const { pages: count, sizes } = entry.pdf;
  const chosen = value.mode === "all" ? countTo(count) : parseAnyPages(value.text, count) ?? [];
  return (
    <SelectGrid file={entry.work.file} sizes={sizes} turn={turn} selected={new Set(chosen)}
      onSelect={(pages) => onChange(pages.size === count ? ALL_PAGES : { mode: "some", text: formatPages(pages) })} />
  );
}
