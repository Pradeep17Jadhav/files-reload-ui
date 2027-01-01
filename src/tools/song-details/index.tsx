import { useState } from "react";
import { Button } from "uireload/components/button";
import { FileUpload } from "uireload/components/file-upload";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import AlbumOutlined from "uireload/icons/AlbumOutlined";
import { useBlobUrl, useFileState } from "../../components/hooks";
import { Pair } from "../../components/layout";
import { MoreOptions } from "../../components/MoreOptions";
import { ResetButton } from "../../components/audio/fields";
import { SoundStage } from "../../components/audio/SoundStage";
import { useForgetSounds } from "../../components/audio/SoundTool";
import type { SoundEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { NO_TAGS, type Tags, type TextTag } from "../../engines/audio/types";
import { errorCode, type ErrorCode } from "../../lib/errors";
import { ACCEPT } from "../../lib/fileType";
import { outName } from "../../lib/names";
import { readablePicture } from "../../lib/pictures";
import { workKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { saveTags } from "../../workers/sound";
import type { ToolProps } from "../registry";
import { tagsOfName } from "./fromName";

const t = TOOL.songDetails;
/** What the songs of an album have in common. */
const SHARED = ["artist", "album", "albumArtist", "year", "genre", "disc", "composer", "cover"] as const;

export default function SongDetails({ tool }: ToolProps) {
  /** Only what a person changed. */
  const edits = useFileState<Partial<Tags>>(() => ({}));
  useForgetSounds();
  const tagsOf = (entry: SoundEntry): Tags => ({ ...entry.sound.tags, ...edits.of(entry) });
  const isSame = (entry: SoundEntry) => Object.entries(edits.of(entry)).every(([name, value]) => entry.sound.tags[name as keyof Tags] === value);
  return (
    <Workspace<SoundEntry>
      tool={tool}
      runLabel={t.run}
      settings={edits.all}
      blocked={({ ready }) => (ready.every(isSame) ? T.sound.nothingYet : null)}
      stage={({ active }) => (
        <div className="song">
          <Cover key={active.work.id} cover={tagsOf(active).cover} onCover={(cover) => edits.set(active, (now) => ({ ...now, cover }))} />
          <SoundStage key={workKey(active.work)} name={active.work.name} plan={{ from: "one", work: active.work, ops: [] }} />
        </div>
      )}
      options={({ active, ready }) => {
        const tags = tagsOf(active);
        const set = (patch: Partial<Tags>) => edits.set(active, (now) => ({ ...now, ...patch }));
        const field = (name: TextTag, lines = 0) => (
          <Textbox fullWidth size="sm" autoComplete="off" label={t.names[name]} value={tags[name]} onValueChange={(text) => set({ [name]: text })} {...(lines ? { multiline: true, minRows: lines, maxRows: 10 } : {})} />
        );
        return (
          <>
            {field("title")}
            {field("artist")}
            {field("album")}
            {field("albumArtist")}
            <Pair>{field("year")}{field("genre")}</Pair>
            <Pair>{field("track")}{field("disc")}</Pair>
            <MoreOptions more={t.more} less={t.fewer}>
              {field("composer")}
              <Pair>{field("bpm")}{field("key")}</Pair>
              {field("comment", 2)}
              {field("lyrics", 4)}
            </MoreOptions>
            <Stack direction="row" wrap spacing={0.75}>
              <Button size="sm" onClick={() => { for (const entry of ready) edits.set(entry, (now) => ({ ...now, ...tagsOfName(entry.work.name) })); }}>{t.fromName(ready.length > 1)}</Button>
              {ready.length > 1 && (
                <Button size="sm" title={t.toAllHelp} onClick={() => { for (const entry of ready) if (entry !== active) edits.set(entry, (now) => ({ ...now, ...Object.fromEntries(SHARED.map((name) => [name, tags[name]])) })); }}>{t.toAll}</Button>
              )}
              <Button size="sm" onClick={() => edits.set(active, { ...NO_TAGS })}>{t.clear}</Button>
            </Stack>
            {ready.length > 1 && <Text size="sm" tone="muted">{t.toAllHelp}</Text>}
            <ResetButton changed={!ready.every(isSame)} run={edits.clear} />
          </>
        );
      }}
      each={async (entry, run) => {
        const { work } = entry;
        return [{ name: outName(work.name, "", work.kind), blob: isSame(entry) ? work.file : await saveTags(work, tagsOf(entry), run), kind: work.kind }];
      }}
    />
  );
}

function Cover({ cover, onCover }: { cover: Blob | null; onCover(cover: Blob | null): void }) {
  const url = useBlobUrl(cover);
  const [error, setError] = useState<ErrorCode | null>(null);
  const choose = async (file: File) => {
    try {
      onCover(await readablePicture(file));
      setError(null);
    } catch (problem) {
      setError(errorCode(problem));
    }
  };
  return (
    <div className="cover">
      <div className="cover-picture">{url ? <img src={url} alt={t.cover} /> : <><AlbumOutlined /><Text as="span" size="sm" tone="muted">{t.empty}</Text></>}</div>
      <div className="cover-buttons">
        <FileUpload variant="button" size="sm" showList={false} value={[]} accept={ACCEPT.image} prompt={cover ? t.otherCover : t.addCover} invalid={!!error} helperText={error ? T.errors[error] : undefined}
          onFilesAdd={([file]) => void choose(file!)} />
        {cover && <Button size="sm" variant="ghost" onClick={() => onCover(null)}>{t.noCover}</Button>}
      </div>
    </div>
  );
}
