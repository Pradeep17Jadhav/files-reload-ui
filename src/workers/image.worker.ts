import { autoLook } from "../engines/image/adjust";
import { release, type Surface } from "../engines/image/canvas";
import { openEdited, type Composition } from "../engines/image/compose";
import { decode } from "../engines/image/decode";
import {
  inspectImage, previewImage, processImage, writeAnimation, writeComposition, writeVersions, type AnimationJob,
} from "../engines/image/pipeline";
import type { TraceOptions } from "../engines/image/trace";
import type { EditedSource, ImageJob, ImageOutput, ImageSource, Op, PreviewJob } from "../engines/image/types";
import { serve } from "./serve";

/** Hands the picture to an engine that is only loaded for this job, and gives its memory back afterwards. */
async function withPicture<Engine, Result>(source: ImageSource, loading: Promise<Engine>, work: (engine: Engine, image: Surface) => Result | Promise<Result>): Promise<Result> {
  const [engine, { image }] = await Promise.all([loading, decode(source)]);
  try {
    return await work(engine, image);
  } finally {
    release(image);
  }
}

const jobs = serve({
  inspect: (source: ImageSource) => inspectImage(source),
  process: (job: ImageJob, { progress }) => processImage(job, progress),
  preview: (job: PreviewJob) => previewImage(job),
  versions: (job: ImageJob & { versions: Op[][] }, { progress }) => writeVersions(job, progress),
  compose: (job: { sources: EditedSource[]; composition: Composition; output: ImageOutput }, { progress }) => writeComposition(job, progress),
  animate: (job: AnimationJob, { progress }) => writeAnimation(job, progress),
  look: async (job: EditedSource) => {
    const image = await openEdited(job);
    const look = autoLook(image);
    release(image);
    return look;
  },
  sheet: (source: ImageSource) => withPicture(source, import("../engines/image/corners"), ({ findSheet }, image) => findSheet(image)),
  cutout: (source: ImageSource) => withPicture(source, import("../engines/image/cutout"), ({ findCutout }, image) => findCutout(image)),
  trace: ({ source, options }: { source: ImageSource; options: TraceOptions }) => withPicture(source, import("../engines/image/trace"), ({ trace }, image) => trace(image, options)),
  faces: (source: ImageSource, { progress }) => withPicture(source, import("../engines/image/face"), ({ findFaces }, { canvas }) => findFaces(canvas, progress)),
  codes: (source: ImageSource) => withPicture(source, import("../engines/image/codes"), ({ findCodes }, image) => findCodes(image)),
});
export type ImageJobs = typeof jobs;
