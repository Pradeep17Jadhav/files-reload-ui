import { Button } from "uireload/components/button";
import { NumberField } from "uireload/components/number-field";
import { Stack } from "uireload/components/stack";
import { Switch } from "uireload/components/switch";
import type { PageSize } from "../../engines/pdf/types";
import { MAX_PAGE, MIN_PAGE, PAPER, toPoints, toUnit, UNIT_DIGITS, type PageUnit } from "../../lib/pageSize";
import { swapSides } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { T } from "../../text/en";
import { ChoiceList } from "../fields";
import { useSettings } from "../hooks";
import { OptionGroup, Pair } from "../layout";

const t = T.pageSize;
type Preset = "original" | "a4" | "letter" | "own";

/** Paper lies the way the page does. */
const paperFor = (paper: "a4" | "letter", page: PageSize): PageSize => (page.width > page.height ? swapSides(PAPER[paper]) : PAPER[paper]);
const same = (a: PageSize, b: PageSize) => Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;

interface Props {
  /** Which page it is about. */
  title: string;
  original: PageSize;
  /** `null` while the page has the size it came with. */
  value: PageSize | null;
  onChange(size: PageSize | null): void;
  /** Gives every page this size. */
  onAll?: ((size: PageSize) => void) | undefined;
}

/** Width and height of one page, by hand or from common paper. */
export function PageSizeFields({ title, original, value, onChange, onAll }: Props) {
  const [settings, set] = useSettings("page-size", { unit: "mm" as PageUnit, lock: true });
  const { unit, lock } = settings;
  const now = value ?? original;
  const preset: Preset = !value ? "original" : same(value, paperFor("a4", original)) ? "a4" : same(value, paperFor("letter", original)) ? "letter" : "own";
  const side = (name: "width" | "height", typed: number | null) => {
    // Leaving the field reports its rounded number again, which is not a change.
    if (!typed || typed === toUnit(now[name], unit)) return;
    const points = toPoints(typed, unit);
    if (!lock) return onChange({ ...now, [name]: points });
    const scale = clamp(points / now[name], MIN_PAGE / Math.min(now.width, now.height), MAX_PAGE / Math.max(now.width, now.height));
    onChange({ width: now.width * scale, height: now.height * scale });
  };
  const field = (name: "width" | "height") => (
    <NumberField fullWidth size="sm" label={t[name]} min={Math.max(0.05, toUnit(MIN_PAGE, unit))} max={toUnit(MAX_PAGE, unit)} precision={UNIT_DIGITS[unit]} step={unit === "in" ? 0.25 : 1}
      value={toUnit(now[name], unit)} endAdornment={unit} onValueChange={(typed) => side(name, typed)} />
  );
  return (
    <OptionGroup title={title}>
      <Pair>
        <ChoiceList<Preset> size="sm" label={t.preset} value={preset}
          options={[{ value: "original", label: t.original }, { value: "a4", label: T.paper.a4 }, { value: "letter", label: T.paper.letter }, { value: "own", label: t.own }]}
          onChange={(next) => onChange(next === "original" ? null : next === "own" ? now : paperFor(next, original))} />
        <ChoiceList<PageUnit> size="sm" label={t.unit} value={unit} options={[{ value: "mm", label: "mm" }, { value: "in", label: t.inches }, { value: "pt", label: t.points }]}
          onChange={(next) => set({ unit: next })} />
      </Pair>
      <Pair>{field("width")}{field("height")}</Pair>
      <Switch size="sm" label={T.tool.resize.lock} checked={lock} onCheckedChange={(next) => set({ lock: next })} />
      {onAll && <Stack direction="row"><Button size="sm" onClick={() => onAll(now)}>{t.all}</Button></Stack>}
    </OptionGroup>
  );
}
