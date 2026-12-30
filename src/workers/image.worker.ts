import { inspectImage, processImage } from "../engines/image/pipeline";
import type { ImageJob, ImageSource } from "../engines/image/types";
import { serve } from "./serve";

const jobs = serve({
  inspect: (source: ImageSource) => inspectImage(source),
  process: (job: ImageJob, { progress }) => processImage(job, progress),
  faces: async (source: ImageSource, { progress }) => {
    const [{ findFaces }, { decode }] = await Promise.all([import("../engines/image/face"), import("../engines/image/decode")]);
    return findFaces((await decode(source)).image.canvas, progress);
  },
});
export type ImageJobs = typeof jobs;
