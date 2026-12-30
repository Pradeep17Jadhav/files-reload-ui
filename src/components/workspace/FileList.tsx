import type { ReactNode } from "react";
import { Avatar } from "uireload/components/avatar";
import { IconButton } from "uireload/components/icon-button";
import { List, ListItem, ListItemButton, ListItemIcon, ListItemText } from "uireload/components/list";
import { Loader } from "uireload/components/loader";
import { NumberField } from "uireload/components/number-field";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import Close from "uireload/icons/Close";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import type { ErrorCode } from "../../lib/errors";
import { formatBytes } from "../../lib/format";
import { T } from "../../text/en";
import { useBlobUrl } from "../hooks";
import type { WorkFile } from "../../lib/workFiles";
import type { Entry } from "./entries";

interface FileListProps {
  entries: Entry[];
  activeId: string | undefined;
  onActivate(id: string): void;
  failures: Record<string, ErrorCode>;
  progress: Record<string, number> | undefined;
  reorder: boolean;
  /** The tool takes one file, so there is no list to look after. */
  single: boolean;
  locked: boolean;
  onOrder(ids: string[]): void;
  onRemove(id: string): void;
  onChange(id: string, change: Partial<WorkFile>): void;
  action: ReactNode;
}

export function FileList(props: FileListProps) {
  const rows = (
    <List className="file-list" disablePadding dense {...(props.reorder && props.entries.length > 1 ? { onReorder: props.onOrder } : {})}>
      {props.entries.map((entry) => <Row key={entry.work.id} entry={entry} {...props} />)}
    </List>
  );
  if (props.single) {
    return (
      <Tile as="section" className="files" maxHeight="100%" padding="sm" aria-label={T.files.list}>
        <Stack direction="row" wrap spacing={1} alignItems="center">{rows}{props.action}</Stack>
      </Tile>
    );
  }
  return (
    <Tile
      as="section"
      className="files"
      maxHeight="100%"
      padding="sm"
      aria-label={T.files.list}
      header={
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Text as="h2" size="sm" weight="semibold">{props.entries.length > 1 ? T.files.count(props.entries.length) : T.files.list}</Text>
          {props.action}
        </Stack>
      }
    >
      {rows}
    </Tile>
  );
}

function details({ work, image, pdf }: Entry): string {
  const parts = [formatBytes(work.size)];
  if (image) parts.push(`${image.width} × ${image.height}`);
  if (pdf) parts.push(T.files.pages(pdf.pages));
  if (work.kind !== "pdf") parts.unshift(work.kind.toUpperCase());
  return parts.join(" · ");
}

function Row({ entry, entries, activeId, onActivate, failures, progress, locked, onRemove, onChange }: FileListProps & { entry: Entry }) {
  const { work, status } = entry;
  const url = useBlobUrl(entry.image?.preview ?? entry.pdf?.preview);
  const error = entry.error ?? failures[work.id];
  const portion = progress?.[work.id];
  const content = (
    <>
      <ListItemIcon>
        <Avatar shape="rounded" size="md" fit="contain" {...(url ? { src: url } : {})}>{status === "checking" ? <Spinner size="sm" /> : <FileTextOutlined />}</Avatar>
      </ListItemIcon>
      <ListItemText
        className="file-text"
        primary={<span className="file-name" title={work.name}>{work.name}</span>}
        secondary={error ? <span className="error-text">{T.errors[error]}</span> : status === "checking" ? T.files.checking : details(entry)}
      />
    </>
  );
  const choosable = activeId !== undefined && status === "ready" && entries.length > 1;
  return (
    <ListItem
      value={work.id}
      textValue={work.name}
      className="file-item"
      disablePadding
      secondaryAction={<IconButton size="sm" variant="ghost" aria-label={T.files.remove(work.name)} disabled={locked} onClick={() => onRemove(work.id)}><Close /></IconButton>}
    >
      <div className="file-body">
        {choosable
          ? <ListItemButton selected={activeId === work.id} onClick={() => onActivate(work.id)}>{content}</ListItemButton>
          : <Stack direction="row" alignItems="center" className="file-row">{content}</Stack>}
        {portion !== undefined && portion < 1 && <Loader size="sm" label={work.name} value={Math.round(portion * 100)} />}
        {entry.image && entry.image.pages > 1 && (
          <NumberField size="sm" className="file-extra" label={T.files.page} min={1} max={entry.image.pages} value={work.page + 1} disabled={locked}
            onValueChange={(page) => page && onChange(work.id, { page: Math.min(page, entry.image!.pages) - 1 })} />
        )}
        {entry.image && work.kind === "svg" && (
          <NumberField size="sm" className="file-extra" label={T.files.svgWidth} min={1} max={16384} value={work.svgWidth} disabled={locked} endAdornment="px"
            onValueChange={(width) => width && onChange(work.id, { svgWidth: width })} />
        )}
      </div>
    </ListItem>
  );
}
