import { useEffect, useState } from "react";
import type { Pcm } from "../../engines/audio/types";
import type { InputKind } from "../../lib/fileType";
import { T } from "../../text/en";
import { hearSound } from "../../workers/sound";
import { StageNote } from "../Stage";
import type { OutFile } from "../workspace/entries";
import { SoundPlayer } from "./SoundPlayer";

/** The finished sound, read back from what will be downloaded. */
export default function SoundResult({ file: { blob, kind, name } }: { file: OutFile }) {
  const [pcm, setPcm] = useState<Pcm | "failed" | null>(null);
  useEffect(() => {
    let gone = false;
    setPcm(null);
    hearSound(blob, kind as InputKind).catch(() => "failed" as const).then((next) => { if (!gone) setPcm(next); });
    return () => { gone = true; };
  }, [blob, kind]);
  if (!pcm) return <StageNote busy title={T.preview.making} />;
  return pcm === "failed" ? <StageNote title={T.preview.failed} /> : <SoundPlayer pcm={pcm} name={name} />;
}
