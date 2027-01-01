import type { ReactNode } from "react";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import type { TextAlign, TextBox, TextFont } from "../../engines/image/textBoxes";
import type { Op } from "../../engines/image/types";
import type { Area } from "../../lib/geometry";
import { T } from "../../text/en";
import { BoxButtons } from "../BoxButtons";
import type { Box } from "../BoxEditor";
import { ChoiceButtons, ChoiceList, choicesOf, ColorField } from "../fields";
import { Pair } from "../layout";
import { useBoxes } from "../useBoxes";
import type { ImageEntry } from "../workspace/entries";
import { EditedBoxes } from "./EditedBoxes";

const t = T.texts;
type Item = Box & TextBox;
export type TextStyle = Omit<TextBox, keyof Area | "text">;

const FONTS = choicesOf<TextFont>(t.fonts);

/** Words on a picture, to type, drag and style. `start` has the places of the first ones. */
export function useTextBoxes(style: TextStyle, start: readonly Area[] = []) {
  const items = useBoxes<Item>(() => start.map((area, i) => ({ ...style, ...area, text: "", id: -i - 1 })));
  const isEmpty = (entry: ImageEntry) => items.of(entry).every(({ text }) => !text.trim());

  const options = (entry: ImageEntry): ReactNode => {
    const now = items.of(entry);
    const chosen = items.chosen(entry);
    /** The selected one, or all of them. */
    const meant = chosen ? [chosen] : now;
    const [first] = meant;
    const change = (patch: Partial<TextStyle>) => items.set(entry, (all) => all.map((item) => (meant.some(({ id }) => id === item.id) ? { ...item, ...patch } : item)));
    return (
      <>
        {now.map((item, i) => (
          <Textbox key={item.id} fullWidth size="sm" multiline minRows={1} maxRows={4} autoComplete="off" label={t.text(i + 1)} value={item.text}
            onFocus={() => items.select(item.id)} onValueChange={(text) => items.set(entry, (all) => all.map((other) => (other.id === item.id ? { ...other, text } : other)))} />
        ))}
        {/* A new one looks like the last one. */}
        <BoxButtons {...items.editing(entry)} addLabel={t.add}
          onAdd={() => items.add(entry, { ...style, ...now.at(-1), text: "", x: 0.2, y: 0.42, width: 0.6, height: 0.16 })} />
        {first && (
          <>
            <Text size="sm" tone="muted">{now.length > 1 && !chosen ? t.hintAll : t.hint}</Text>
            <ChoiceList size="sm" label={t.font} value={first.font} options={FONTS} onChange={(font) => change({ font })} />
            <ChoiceButtons<TextAlign> size="sm" label={t.align} value={first.align} options={choicesOf(t.aligns)} onChange={(align) => change({ align })} />
            <ColorField value={first.color} swatches={["#ffffff", "#000000", "#ffe14d", "#e5484d"]} onChange={(color) => change({ color })} />
            <Pair>
              <Switch label={t.outline} checked={first.outline !== null} onCheckedChange={(on) => change({ outline: on ? "#000000" : null })} />
              <Switch label={t.capitals} checked={first.capitals} onCheckedChange={(capitals) => change({ capitals })} />
            </Pair>
            {first.outline !== null && <ColorField label={t.outlineColor} value={first.outline} swatches={["#000000", "#ffffff"]} onChange={(outline) => change({ outline })} />}
          </>
        )}
      </>
    );
  };

  return {
    /** Changes with everything that a person did here. */
    all: items.all,
    isEmpty,
    ops: (entry: ImageEntry): Op[] => (isEmpty(entry) ? [] : [{ type: "texts", texts: items.areas(entry) }]),
    options,
    /** The picture after `ops`, which has to include those from here, with the boxes over it. */
    stage: (entry: ImageEntry, ops: Op[]): ReactNode => (
      <EditedBoxes entry={entry} ops={ops} look="text" {...items.editing(entry)} />
    ),
  };
}
