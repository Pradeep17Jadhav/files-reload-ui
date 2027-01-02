import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import { Avatar } from "uireload/components/avatar";
import { IconButton } from "uireload/components/icon-button";
import { List, ListItem, ListItemButton, ListItemIcon, ListItemText } from "uireload/components/list";
import { Loader } from "uireload/components/loader";
import { Menu } from "uireload/components/menu";
import { NumberField } from "uireload/components/number-field";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import Close from "uireload/icons/Close";
import Crop from "uireload/icons/Crop";
import DeleteOutlined from "uireload/icons/DeleteOutlined";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import MoreHoriz from "uireload/icons/MoreHoriz";
import MovieOutlined from "uireload/icons/MovieOutlined";
import MusicOutlined from "uireload/icons/MusicOutlined";
import SortAsc from "uireload/icons/SortAsc";
import type { ErrorCode } from "../../lib/errors";
import { formatBytes, formatTime } from "../../lib/format";
import { isSound, isVideo } from "../../lib/fileType";
import { T } from "../../text/en";
import { useBlobUrl } from "../hooks";
import { cameAs, editedWork, type WorkFile } from "../../lib/workFiles";
import type { Entry, ImageEntry } from "./entries";

/** Only loaded when someone opens it. */
const QuickEdit = lazy(() => import("../image/QuickEdit"));

const isPicture = (entry: Entry): entry is ImageEntry => entry.status === "ready" && entry.image !== undefined;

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
  onRemoveAll(): void;
  /** Other versions of some files. */
  onChange(versions: WorkFile[]): void;
  /** Pictures can be cropped, turned and resized right here. */
  editable: boolean;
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
        <Stack direction="row" wrap spacing={1} alignItems="center" justifyContent="space-between">
          <Text as="h2" size="sm" weight="semibold">{props.entries.length > 1 ? T.files.count(props.entries.length) : T.files.list}</Text>
          <Stack direction="row" spacing={0.5} alignItems="center" className="file-actions">
            {props.action}
            {props.entries.length > 1 && <ListMenu {...props} />}
          </Stack>
        </Stack>
      }
    >
      {rows}
    </Tile>
  );
}

/** What can be done with all files at once. */
function ListMenu({ entries, reorder, locked, onOrder, onRemoveAll }: FileListProps) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const sort = () => {
    // As people count: page 2 comes before page 10.
    const { compare } = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    onOrder([...entries].sort((a, b) => compare(a.work.name, b.work.name)).map(({ work }) => work.id));
  };
  return (
    <>
      <IconButton ref={anchor} size="sm" variant="ghost" aria-label={T.files.more} title={T.files.more} disabled={locked} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><MoreHoriz /></IconButton>
      <Menu label={T.files.more} anchor={anchor} align="end" open={open} onOpenChange={setOpen} onAction={(id) => (id === "sort" ? sort() : onRemoveAll())}
        items={[...(reorder ? [{ id: "sort", label: T.files.sort, icon: <SortAsc /> }] : []), { id: "clear", label: T.files.removeAll, icon: <DeleteOutlined /> }]} />
    </>
  );
}

function details({ work, image, pdf, sound }: Entry): string {
  const { size, kind } = cameAs(work);
  const parts = [formatBytes(size)];
  if (image) parts.push(`${image.width} × ${image.height}`);
  if (pdf) parts.push(T.files.pages(pdf.pages));
  if (sound) parts.push(formatTime(sound.seconds));
  if (kind !== "pdf") parts.unshift(kind.toUpperCase());
  if (work.came) parts.push(T.quick.edited);
  return parts.join(" · ");
}

function Row({ entry, entries, activeId, onActivate, failures, progress, locked, editable, onRemove, onChange }: FileListProps & { entry: Entry }) {
  const { work, status } = entry;
  /** What the person asked for, also while it is still being read. */
  const { page, svgWidth } = entry.next ?? work;
  const url = useBlobUrl(entry.image?.preview ?? entry.pdf?.preview ?? entry.sound?.tags.cover);
  const error = entry.error ?? failures[work.id];
  const portion = progress?.[work.id];
  const [editing, setEditing] = useState(false);
  const content = (
    <>
      <ListItemIcon>
        <Avatar shape="rounded" size="md" fit="contain" {...(url ? { src: url } : {})}>{status === "checking" ? <Spinner size="sm" /> : isVideo(work.kind) && !work.error ? <MovieOutlined /> : isSound(work.kind) && !work.error ? <MusicOutlined /> : <FileTextOutlined />}</Avatar>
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
      secondaryAction={
        <Stack direction="row">
          {editable && entry.image && status === "ready" && (
            <IconButton size="sm" variant="ghost" aria-label={T.quick.editName(work.name)} title={T.quick.edit} disabled={locked} onClick={() => setEditing(true)}><Crop /></IconButton>
          )}
          <IconButton size="sm" variant="ghost" aria-label={T.files.remove(work.name)} disabled={locked} onClick={() => onRemove(work.id)}><Close /></IconButton>
        </Stack>
      }
    >
      <div className="file-body">
        {choosable
          ? <ListItemButton selected={activeId === work.id} onClick={() => onActivate(work.id)}>{content}</ListItemButton>
          : <Stack direction="row" spacing={1.5} alignItems="center" className="file-row">{content}</Stack>}
        {portion !== undefined && portion < 1 && <Loader size="sm" label={work.name} value={Math.round(portion * 100)} />}
        {entry.image && entry.image.pages > 1 && (
          <NumberField size="sm" className="file-extra" label={T.files.page} min={1} max={entry.image.pages} value={page + 1} disabled={locked}
            onValueChange={(next) => next && onChange([{ ...(entry.next ?? work), page: Math.min(next, entry.image!.pages) - 1 }])} />
        )}
        {entry.image && work.kind === "svg" && (
          <NumberField size="sm" className="file-extra" label={T.files.svgWidth} min={1} max={16384} value={svgWidth} disabled={locked} endAdornment="px"
            onValueChange={(width) => width && onChange([{ ...(entry.next ?? work), svgWidth: width }])} />
        )}
      </div>
      {editing && isPicture(entry) && (
        <Suspense fallback={null}>
          <QuickEdit entry={entry} all={entries.filter(isPicture)} onClose={() => setEditing(false)}
            onApply={(edits) => {
              setEditing(false);
              onChange(edits.filter(({ ops }) => ops.length).map(({ entry: { work: before, image }, ops }) => editedWork(before, ops, image.alpha)));
            }}
            onReset={work.came && (() => { setEditing(false); onChange([work.came!]); })} />
        </Suspense>
      )}
    </ListItem>
  );
}
