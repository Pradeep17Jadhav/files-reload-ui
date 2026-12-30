import { useRef, useState, type ReactNode, type Ref } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { Avatar } from "uireload/components/avatar";
import { Chip } from "uireload/components/chip";
import { IconButton } from "uireload/components/icon-button";
import { List, ListItem, ListItemButton, ListItemIcon, ListItemText } from "uireload/components/list";
import { Menu } from "uireload/components/menu";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import ArrowRight from "uireload/icons/ArrowRight";
import Download from "uireload/icons/Download";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import { navigate } from "../../app/router";
import { handOver, setUnsaved } from "../../app/session";
import { formatBytes, percentChange } from "../../lib/format";
import { uniqueNames } from "../../lib/names";
import { T } from "../../text/en";
import { toolPath, toolsFor, type ToolMeta } from "../../tools/registry";
import { makeZip } from "../../workers/clients";
import { useBlobUrl } from "../hooks";
import { newId, type ImageOrigin } from "./files";
import type { FileKind } from "../../lib/fileType";

export interface OutFile {
  name: string;
  blob: Blob;
  kind: FileKind;
  /** Size of the file it was made from, to compare with. */
  before?: number;
  notes?: string[];
  origin?: ImageOrigin;
}

function save(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const STEP = 24;

interface ResultsProps {
  tool: ToolMeta;
  files: OutFile[];
  failed: number;
  stale: boolean;
  tabs: ReactNode;
  /** The file that is shown large. */
  picked: number;
  onPick(index: number): void;
  sectionRef: Ref<HTMLElement>;
}

export function Results({ tool, files, failed, stale, tabs, picked, onPick, sectionRef }: ResultsProps) {
  const [shown, setShown] = useState(STEP);
  const [zipping, setZipping] = useState(false);
  const [zipFailed, setZipFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const saved = useRef(new Set<OutFile>());
  const anchor = useRef<HTMLButtonElement>(null);
  const names = uniqueNames(files.map((file) => file.name));

  const download = (file: OutFile, name: string) => {
    save(file.blob, name);
    saved.current.add(file);
    if (saved.current.size === files.length) setUnsaved(false);
  };
  const downloadAll = async () => {
    setZipping(true);
    setZipFailed(false);
    try {
      save(await makeZip(files.map((file, i) => ({ name: names[i]!, input: file.blob }))), `filesreload-${tool.id}.zip`);
      setUnsaved(false);
    } catch {
      setZipFailed(true);
    }
    setZipping(false);
  };

  const next = toolsFor(files.map((file) => (file.kind === "pdf" ? "pdf" : "image")))
    .filter((other) => other.id !== tool.id && other.id !== "unlock-pdf" && (files.length === 1 || other.multiple));
  const go = (id: string) => {
    const target = next.find((other) => other.id === id);
    if (!target) return;
    handOver(files.map((file, i) => ({
      id: newId(), name: names[i]!, file: file.blob, size: file.blob.size, kind: file.kind, page: 0, svgWidth: null,
      ...(file.origin ? { origin: file.origin } : {}),
    })));
    setUnsaved(false);
    navigate(toolPath(target));
  };
  // A protected file cannot be opened by the other tools.
  const canContinue = next.length > 0 && tool.id !== "protect-pdf";

  const single = files.length === 1;

  return (
    <Tile
      as="section"
      ref={sectionRef}
      tabIndex={-1}
      className="panel results"
      maxHeight="100%"
      aria-label={T.results.title}
      header={tabs}
      footer={
        <Stack spacing={1} className="run">
          {single ? (
            <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Download />} aria-label={T.results.downloadName(names[0]!)} onClick={() => download(files[0]!, names[0]!)}>
              {T.results.download}
            </Button>
          ) : (
            <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Download />} loading={zipping} loadingText={T.results.zipping} onClick={() => void downloadAll()}>{T.results.all}</Button>
          )}
          {canContinue && (
            <>
              <Button ref={anchor} fullWidth endIcon={<ArrowRight />} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{T.results.continue}</Button>
              <Menu label={T.results.continue} anchor={anchor} align="end" open={open} onOpenChange={setOpen} onAction={go}
                items={next.map((other) => ({ id: other.id, label: other.name, icon: other.icon }))} />
            </>
          )}
        </Stack>
      }
    >
      <Stack spacing={1.5}>
        <Text as="h2" size="lg" weight="semibold">{failed ? T.run.doneSome(files.length, failed) : T.run.done(files.length)}</Text>
        {stale && <Alert size="sm" tone="info">{T.run.optionsChanged}</Alert>}
        {zipFailed && <Alert size="sm" tone="danger">{T.errors.memory}</Alert>}
        <List disablePadding dense className="result-list">
          {files.slice(0, shown).map((file, i) => (
            <Result key={i} file={file} name={names[i]!} single={single} picked={picked === i} onPick={() => onPick(i)} onDownload={() => download(file, names[i]!)} />
          ))}
        </List>
        {files.length > shown && <Button onClick={() => setShown(shown + 100)}>{T.results.showMore(Math.min(100, files.length - shown))}</Button>}
      </Stack>
    </Tile>
  );
}

export const SHOWN_BY_BROWSERS: ReadonlySet<FileKind> = new Set<FileKind>(["jpg", "png", "webp", "gif", "bmp", "ico", "avif"]);

interface ResultProps {
  file: OutFile;
  name: string;
  single: boolean;
  picked: boolean;
  onPick(): void;
  onDownload(): void;
}

function Result({ file, name, single, picked, onPick, onDownload }: ResultProps) {
  const url = useBlobUrl(SHOWN_BY_BROWSERS.has(file.kind) ? file.blob : null);
  const change = file.before === undefined ? null : percentChange(file.before, file.blob.size);
  const text = (
    <ListItemText
      className="file-text"
      primary={<span className="file-name" title={name}>{name}</span>}
      secondary={
        <>
          <span className="file-meta">
            {file.before !== undefined && <><span className="sr-only">{T.results.before} </span>{formatBytes(file.before)} → <span className="sr-only">{T.results.after} </span></>}
            <strong>{formatBytes(file.blob.size)}</strong>
            {change !== null && (
              <Chip size="sm" variant="soft" tone={change < 0 ? "success" : "neutral"}>
                {change < 0 ? T.results.smaller(-change) : change > 0 ? T.results.larger(change) : T.results.same}
              </Chip>
            )}
          </span>
          {file.notes?.map((note) => <span key={note} className="file-note">{note}</span>)}
        </>
      }
    />
  );
  if (single) return <ListItem disablePadding>{text}</ListItem>;
  return (
    <ListItem disablePadding secondaryAction={<IconButton size="sm" variant="ghost" aria-label={T.results.downloadName(name)} onClick={onDownload}><Download /></IconButton>}>
      <ListItemButton selected={picked} onClick={onPick}>
        <ListItemIcon><Avatar shape="rounded" size="sm" fit="contain" {...(url ? { src: url } : {})}><FileTextOutlined /></Avatar></ListItemIcon>
        {text}
      </ListItemButton>
    </ListItem>
  );
}
