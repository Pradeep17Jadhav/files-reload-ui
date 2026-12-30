import { recognize } from "../engines/ocr/recognize";
import type { Language } from "../engines/ocr/languages";
import type { Size } from "../lib/geometry";
import { serve } from "./serve";

const jobs = serve({
  read: ({ picture, size, languages }: { picture: Blob; size: Size; languages: Language[] }, { progress }) => recognize(picture, size, languages, progress),
});
export type OcrJobs = typeof jobs;
