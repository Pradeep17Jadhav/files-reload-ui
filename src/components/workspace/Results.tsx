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
import MovieOutlined from "uireload/icons/MovieOutlined";
import MusicOutlined from "uireload/icons/MusicOutlined";
import { navigate } from "../../app/RouterLink";
import { handOver, setUnsaved } from "../../app/session";
import { download } from "../../lib/download";
import { groupOf, isInput, isSound, isVideo, shownByBrowsers, type InputKind } from "../../lib/fileType";
import { formatBytes, percentChange } from "../../lib/format";
import { uniqueNames } from "../../lib/names";
import { T } from "../../text/en";
import { canOpen, toolPath, toolsFor, type ToolMeta } from "../../tools/registry";
import { makeZip } from "../../workers/clients";
import { canCopy, CopyResult } from "../CopyResult";
import { useBlobUrl } from "../hooks";
import { makeWorkFile, plainOrigin, type WorkFile } from "../../lib/workFiles";
import type { OutFile } from "./entries";

/** What was downloaded. It stays known when a person goes back to the options and returns. */
const saved = new WeakSet<OutFile>();

/** What people often do next, in this order. The first few that fit are one press away, and the others are in a menu. */
const NEXT = [
  "trim-video", "mute-video", "extract-audio",
  "crop-image", "resize-image", "compress-image", "round-corners", "convert-image", "images-to-pdf",
  "compress-pdf", "merge-pdf", "rearrange-pdf", "sign-pdf", "protect-pdf",
  "trim-audio", "fade-audio", "change-volume", "convert-audio", "compress-audio",
];

/** How many are listed at first. */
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
  const [going, setGoing] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const names = uniqueNames(files.map((file) => file.name));

  const save = (file: OutFile, name: string) => {
    download(file.blob, name);
    saved.add(file);
    if (files.every((each) => saved.has(each))) setUnsaved(false);
  };
  const downloadAll = async () => {
    setZipping(true);
    setZipFailed(false);
    try {
      download(await makeZip(files.map((file, i) => ({ name: names[i]!, input: file.blob }))), `filesreload-${tool.id}.zip`);
      setUnsaved(false);
    } catch {
      setZipFailed(true);
    }
    setZipping(false);
  };

  // A protected result cannot be opened by the others, and a good file is of no use to a tool for locked or damaged ones.
  const kinds = files.map(({ kind }) => kind);
  const next = tool.locks || !kinds.every(isInput) ? [] : toolsFor(kinds.map(groupOf)).filter((other) => other !== tool && !other.takes && kinds.every((kind) => canOpen(other, kind as InputKind)));
  const go = async (id: string) => {
    const target = next.find((other) => other.id === id);
    if (!target || going) return;
    setGoing(true);
    const works: WorkFile[] = [];
    // One after the other, since a large picture takes much memory while it is written.
    for (const [i, file] of files.entries()) works.push(await workOf(file, names[i]!));
    handOver(works);
    setUnsaved(false);
    navigate(toolPath(target));
  };
  const soon = NEXT.flatMap((id) => next.filter((other) => other.id === id)).slice(0, 3);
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
            <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Download />} aria-label={T.results.downloadName(names[0]!)} onClick={() => save(files[0]!, names[0]!)}>
              {T.results.download}
            </Button>
          ) : (
            <Button fullWidth size="lg" variant="solid" tone="primary" startIcon={<Download />} loading={zipping} loadingText={T.results.zipping} onClick={() => void downloadAll()}>{T.results.all}</Button>
          )}
          {single && canCopy(files[0]!.kind) && <CopyResult kind={files[0]!.kind} get={() => files[0]!.blob} />}
          {next.length > 0 && (
            <>
              <Text as="h3" size="sm" weight="medium">{T.results.continue}</Text>
              <Stack direction="row" wrap spacing={0.75} className="next-tools">
                {soon.map((other) => <Button key={other.id} size="sm" startIcon={other.icon} disabled={going} onClick={() => void go(other.id)}>{other.name}</Button>)}
                <Button ref={anchor} size="sm" disabled={going} endIcon={<ArrowRight />} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{T.results.more}</Button>
              </Stack>
              <Menu label={T.results.continue} anchor={anchor} align="end" open={open} onOpenChange={setOpen} onAction={(id) => void go(id)}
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
            <Result key={i} file={file} name={names[i]!} single={single} picked={picked === i} onPick={() => onPick(i)} onDownload={() => save(file, names[i]!)} />
          ))}
        </List>
        {files.length > shown && <Button onClick={() => setShown(shown + 100)}>{T.results.showMore(Math.min(100, files.length - shown))}</Button>}
      </Stack>
    </Tile>
  );
}

/** A result as a file for the next tool, with the best pixels there are. */
async function workOf({ blob, kind, origin, lossless }: OutFile, name: string): Promise<WorkFile> {
  const work = makeWorkFile(name, blob, kind as InputKind);
  if (origin) return { ...work, origin };
  // Without memory for that, the file as it was saved will do.
  const best = await lossless?.().catch(() => null);
  if (best && isSound(kind)) return { ...work, best };
  return best ? { ...work, origin: plainOrigin(makeWorkFile(name, best, "png")) } : work;
}

interface ResultProps {
  file: OutFile;
  name: string;
  single: boolean;
  picked: boolean;
  onPick(): void;
  onDownload(): void;
}

function Result({ file, name, single, picked, onPick, onDownload }: ResultProps) {
  const url = useBlobUrl(shownByBrowsers(file.kind) ? file.blob : null);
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
                {T.results.change(change)}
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
        <ListItemIcon><Avatar shape="rounded" size="sm" fit="contain" {...(url ? { src: url } : {})}>{isVideo(file.kind) ? <MovieOutlined /> : isSound(file.kind) ? <MusicOutlined /> : <FileTextOutlined />}</Avatar></ListItemIcon>
        {text}
      </ListItemButton>
    </ListItem>
  );
}
