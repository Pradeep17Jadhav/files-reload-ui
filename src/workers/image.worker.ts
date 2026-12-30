import { inspectImage, processImage } from "../engines/image/pipeline";
import type { TraceOptions } from "../engines/image/trace";
import type { ImageJob, ImageSource } from "../engines/image/types";
import { serve } from "./serve";

const jobs = serve({
  inspect: (source: ImageSource) => inspectImage(source),
  process: (job: ImageJob, { progress }) => processImage(job, progress),
  sheet: async (source: ImageSource) => {
    const [{ findSheet }, { decode }] = await Promise.all([import("../engines/image/corners"), import("../engines/image/decode")]);
    return findSheet((await decode(source)).image);
  },
  cutout: async (source: ImageSource) => {
    const [{ findCutout }, { decode }] = await Promise.all([import("../engines/image/cutout"), import("../engines/image/decode")]);
    return findCutout((await decode(source)).image);
  },
  trace: async ({ source, options }: { source: ImageSource; options: TraceOptions }) => {
    const [{ trace }, { decode }] = await Promise.all([import("../engines/image/trace"), import("../engines/image/decode")]);
    return trace((await decode(source)).image, options);
  },
  faces: async (source: ImageSource, { progress }) => {
    const [{ findFaces }, { decode }] = await Promise.all([import("../engines/image/face"), import("../engines/image/decode")]);
    return findFaces((await decode(source)).image.canvas, progress);
  },
});
export type ImageJobs = typeof jobs;
