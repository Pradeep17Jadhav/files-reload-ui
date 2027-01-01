import { Children, type ReactNode } from "react";
import { Divider } from "uireload/components/divider";
import { Grid } from "uireload/components/grid";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";

/** Two fields beside each other. */
export function Pair({ children }: { children: ReactNode }) {
  return <Grid container spacing={1.5}>{Children.map(children, (child) => <Grid size={6}>{child}</Grid>)}</Grid>;
}

/** Options that belong together, under a name. */
export function OptionGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack spacing={1.25} role="group" aria-label={title}>
      <Divider />
      <Text as="h3" size="sm" weight="semibold">{title}</Text>
      {children}
    </Stack>
  );
}
