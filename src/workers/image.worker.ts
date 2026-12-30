import { inspectImage, processImage } from "../engines/image/pipeline";
import type { ImageJob, ImageSource } from "../engines/image/types";
import { serve } from "./serve";

serve({
  inspect: (source: ImageSource) => inspectImage(source),
  process: (job: ImageJob, { progress }) => processImage(job, progress),
});
