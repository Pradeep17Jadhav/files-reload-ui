import type { Cut, VideoInfo } from "../engines/video/types";
import type { InputKind } from "../lib/fileType";
import { WorkerPool, type RunOptions } from "./pool";
import type { VideoJobs } from "./video.worker";

/** The way from the page to the video engine. Only loaded with the first video. */
const pool = new WorkerPool<VideoJobs>(() => new Worker(new URL("./video.worker.ts", import.meta.url), { type: "module", name: "video" }), () => 1);

export const inspectVideo = (file: Blob, kind: InputKind, run: RunOptions = {}): Promise<VideoInfo> => pool.run("inspect", { file, kind }, run);
/** A part of a video, or a video without its sound, as it was written before. */
export const cutVideo = (file: Blob, kind: InputKind, cut: Cut, run: RunOptions = {}): Promise<Blob> => pool.run("cut", { file, kind, cut }, run);
