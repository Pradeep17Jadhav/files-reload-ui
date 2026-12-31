import type { CSSProperties, ReactNode, Ref } from "react";
import type { Composition, Placed } from "../../engines/image/compose";
import { areaStyle, PictureFrame } from "../PictureFrame";
import type { ImageEntry } from "../workspace/entries";
import type { ZoomBoxProps } from "../Zoom";
import { useSharp } from "./Preview";

const inPercent = (value: number): string => `${value * 100}%`;

/** One picture in its place, drawn by the browser itself, so that it follows every change at once. */
export function PlacedPicture({ entry, from }: { entry: ImageEntry } & Pick<Placed, "from">) {
  const src = useSharp(entry);
  return src ? (
    <img src={src} alt="" draggable={false}
      style={{ width: inPercent(1 / from.width), height: inPercent(1 / from.height), left: inPercent(-from.x / from.width), top: inPercent(-from.y / from.height) }} />
  ) : null;
}

interface Props {
  entries: readonly ImageEntry[];
  composition: Composition;
  /** Makes the place of each picture. Without it, places only show their picture. */
  place?(props: { index: number; style: CSSProperties; className: string; children: ReactNode }): ReactNode;
  frameRef?: Ref<HTMLDivElement>;
  onPinch?: ZoomBoxProps["onPinch"];
}

/** Several pictures on one, as the engine will make it. */
export function Composed({ entries, composition: { width, height, color, items }, place, ...frame }: Props) {
  return (
    <PictureFrame src={undefined} size={{ width, height }} className="clear composed" style={color ? { background: color } : {}} {...frame}>
      {items.map(({ source, at, from, radius }, index) => {
        const entry = entries[source];
        if (!entry) return null;
        const props = {
          index, className: "placed", children: <PlacedPicture entry={entry} from={from} />,
          style: {
            ...areaStyle({ x: at.x / width, y: at.y / height, width: at.width / width, height: at.height / height }),
            borderRadius: `${inPercent(radius / at.width)} / ${inPercent(radius / at.height)}`,
          },
        };
        return place ? place(props) : <div key={entry.work.id} className={props.className} style={props.style}>{props.children}</div>;
      })}
    </PictureFrame>
  );
}
