import { Chip } from "uireload/components/chip";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import type { Choice } from "./fields";

interface Props<V extends string | number> {
  label: string;
  options: readonly Choice<V>[];
  /** Those that are on. */
  selected: readonly V[];
  onPress(value: V): void;
  /** The label is only read aloud, since what is above says the same. */
  bare?: boolean;
}

/** Common values that are one press away. */
export function Shortcuts<V extends string | number>({ label, options, selected, onPress, bare = false }: Props<V>) {
  return (
    <Stack spacing={0.75} className="shortcuts" role="group" aria-label={label}>
      {!bare && <Text as="span" size="sm" weight="medium" aria-hidden="true">{label}</Text>}
      <Stack direction="row" wrap spacing={0.5}>
        {options.map(({ value, label: name }) => (
          <Chip key={value} size="sm" shape="rounded" intent="button" variant="outline" selected={selected.includes(value)} onClick={() => onPress(value)}>{name}</Chip>
        ))}
      </Stack>
    </Stack>
  );
}
