import type { CSSProperties } from "react";
import { Chip } from "uireload/components/chip";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { RATIOS, ratioOf } from "../lib/shapes";
import { T } from "../text/en";

const NAMES: Readonly<Record<string, string>> = { free: T.crop.free, original: T.crop.original, circle: T.crop.circle };

interface Props {
  label?: string;
  value: string;
  /** Shapes that come before and after the common ones, such as `free` and `circle`. */
  first?: readonly string[];
  last?: readonly string[];
  onChange(shape: string): void;
}

/** Common shapes to choose with one press, each with a small drawing of itself. */
export function ShapePicker({ label = T.crop.ratio, value, first = [], last = [], onChange }: Props) {
  return (
    <Stack spacing={0.75} role="group" aria-label={label}>
      <Text as="span" size="sm" weight="medium" aria-hidden="true">{label}</Text>
      <Stack direction="row" wrap spacing={0.5}>
        {[...first, ...RATIOS, ...last].map((shape) => (
          <Chip key={shape} size="sm" shape="rounded" intent="button" variant="outline" selected={shape === value} onClick={() => onChange(shape)}
            icon={<span className="shape-icon" data-shape={shape} style={{ "--ratio": ratioOf(shape, { width: 4, height: 3 }) ?? 1.3 } as CSSProperties} />}>
            {NAMES[shape] ?? shape}
          </Chip>
        ))}
      </Stack>
    </Stack>
  );
}
