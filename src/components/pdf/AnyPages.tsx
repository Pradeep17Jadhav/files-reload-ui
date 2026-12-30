import { RadioGroup } from "uireload/components/radio-group";
import { Textbox } from "uireload/components/textbox";
import { AppError } from "../../lib/errors";
import { parseRanges } from "../../lib/pageRanges";
import { T } from "../../text/en";

/** All pages, or some by number, for tools that take several files with different numbers of pages. */
export interface AnyPagesValue {
  mode: "all" | "some";
  text: string;
}
export const ALL_PAGES: AnyPagesValue = { mode: "all", text: "" };

const parse = (text: string, count: number): number[] | null => {
  // "3-" means up to the end, so it depends on the file. Numbers past its end are left out.
  const highest = Math.max(count, ...(text.match(/\d+/g) ?? []).map(Number));
  if (highest > 100_000) return null;
  const groups = parseRanges(text, highest);
  return groups && [...new Set(groups.flat())].filter((page) => page < count).sort((a, b) => a - b);
};

export const anyPagesWrong = (value: AnyPagesValue): boolean => value.mode === "some" && parse(value.text, 1) === null;

/** The pages for one file, from 0. `null` stands for all of them. */
export function pagesOf(value: AnyPagesValue, count: number): number[] | null {
  if (value.mode === "all") return null;
  const pages = parse(value.text, count);
  if (!pages?.length) throw new AppError("no-pages");
  return pages;
}

export function AnyPages({ value, onChange }: { value: AnyPagesValue; onChange(value: AnyPagesValue): void }) {
  const wrong = value.text.trim() !== "" && anyPagesWrong(value);
  return (
    <>
      <RadioGroup orientation="horizontal" label={T.pages.range} value={value.mode}
        onValueChange={(mode) => mode && onChange({ ...value, mode: mode as "all" | "some" })}
        options={[{ value: "all", label: T.pages.all }, { value: "some", label: T.pages.some }]} />
      {value.mode === "some" && (
        <Textbox fullWidth aria-label={T.pages.some} placeholder="2, 5-8" autoComplete="off" value={value.text} invalid={wrong}
          helperText={wrong ? T.pages.rangeInvalid : T.pages.rangeHelp} onValueChange={(text) => onChange({ ...value, text })} />
      )}
    </>
  );
}
