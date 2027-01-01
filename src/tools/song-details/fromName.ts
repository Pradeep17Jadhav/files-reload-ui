import type { Tags } from "../../engines/audio/types";
import { baseName } from "../../lib/names";

/** What the name of a file says about its song: `03 - Artist - Title`, `Artist - Title`, `03. Title` or only a title. */
export function tagsOfName(name: string): Partial<Tags> {
  const text = baseName(name).replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const [, disc, track, rest] = /^(?:(\d)-)?(\d{1,3})(?:\s*[-.)]\s*|\s+)(?=\D)(.+)$/.exec(text) ?? [null, undefined, undefined, text];
  const parts = rest!.split(/\s+[-–—]\s+/).map((part) => part.trim()).filter(Boolean);
  const title = parts.at(-1) ?? "";
  return {
    ...(title ? { title } : {}),
    ...(parts.length > 1 ? { artist: parts[0]! } : {}),
    ...(parts.length > 2 ? { album: parts.slice(1, -1).join(" - ") } : {}),
    ...(track ? { track: String(Number(track)) } : {}),
    ...(disc ? { disc } : {}),
  };
}
