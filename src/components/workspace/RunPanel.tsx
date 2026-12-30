import type { ReactNode } from "react";
import { Button } from "uireload/components/button";
import { Loader } from "uireload/components/loader";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import { T } from "../../text/en";

interface Props {
  name: string;
  tabs: ReactNode;
  options: ReactNode;
  /** `null` while nothing runs. */
  progress: { done: number; total: number; portion: number } | null;
  /** Why it cannot start, in words. */
  reason: string | null;
  runLabel: string;
  onStart(): void;
  onCancel(): void;
}

/** The choices of a tool, with the button that starts it or the progress of its run. */
export function RunPanel({ name, tabs, options, progress, reason, runLabel, onStart, onCancel }: Props) {
  return (
    <Tile
      as="aside"
      className="panel"
      maxHeight="100%"
      aria-label={name}
      {...(tabs ? { header: tabs } : {})}
      footer={
        <Stack spacing={1} className="run">
          {progress ? (
            <>
              <Loader striped label={T.run.working} {...(progress.portion > 0 ? { value: Math.min(99, Math.round(progress.portion * 100)), showValue: true } : {})} />
              <Text size="sm" tone="muted">{progress.total > 1 ? T.run.fileOf(Math.min(progress.total, progress.done + 1), progress.total) : T.run.working}</Text>
              <Button fullWidth onClick={onCancel}>{T.run.cancel}</Button>
            </>
          ) : (
            <>
              {reason && <Text id="why-not" size="sm" tone="muted">{reason}</Text>}
              <Button fullWidth size="lg" variant="solid" tone="primary" disabled={reason !== null} {...(reason ? { "aria-describedby": "why-not" } : {})} onClick={onStart}>{runLabel}</Button>
            </>
          )}
        </Stack>
      }
    >
      {options
        ? <fieldset disabled={progress !== null} className="options">{options}</fieldset>
        : <Text size="sm" tone="muted">{T.files.noOptions}</Text>}
    </Tile>
  );
}
