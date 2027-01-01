import type { Cut } from "../engines/video/types";
import type { InputKind } from "../lib/fileType";
import { serve } from "./serve";

const engineOf = (kind: InputKind) => (kind === "webm" ? import("../engines/video/webm") : import("../engines/video/mp4"));

const handlers = serve({
  inspect: async ({ file, kind }: { file: Blob; kind: InputKind }) => (await engineOf(kind)).inspect(file),
  cut: async ({ file, kind, cut }: { file: Blob; kind: InputKind; cut: Cut }, { progress }) => (await engineOf(kind)).cut(file, cut, progress),
});
export type VideoJobs = typeof handlers;
