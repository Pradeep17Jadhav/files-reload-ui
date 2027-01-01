import { useEffect, useState } from "react";
import type { Pcm } from "../../engines/audio/types";
import { workKey, type WorkFile } from "../../lib/workFiles";
import { makeSound, openSound, planKey, type SoundPlan } from "../../workers/sound";
import { useMade } from "../hooks";
import { SoundPlayer, type SoundPlayerProps } from "./SoundPlayer";

type Shown = Omit<SoundPlayerProps, "pcm" | "before" | "failed">;

/** The sound of a file, once it is open. */
export function useSound(work: WorkFile): Pcm | null {
  const [pcm, setPcm] = useState<Pcm | null>(null);
  const key = workKey(work);
  useEffect(() => {
    let gone = false;
    openSound(work).then((next) => { if (!gone) setPcm(next); }, () => {});
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return pcm;
}

/** The sound as it will be, made again a moment after a choice changes, and as it came. */
export function SoundStage({ plan, compare, ...shown }: Shown & { plan: SoundPlan; compare?: WorkFile }) {
  const { made, busy, failed } = useMade((signal) => makeSound(plan, { signal }), planKey(plan));
  return compare
    ? <Compared {...shown} work={compare} pcm={made} busy={busy || !!shown.busy} failed={failed} />
    : <SoundPlayer {...shown} pcm={made} busy={busy || !!shown.busy} failed={failed} />;
}

function Compared({ work, ...player }: SoundPlayerProps & { work: WorkFile }) {
  return <SoundPlayer {...player} before={useSound(work)} />;
}
