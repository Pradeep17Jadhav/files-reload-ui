import { downloadZip } from "client-zip";
import { serve } from "./serve";

const jobs = serve({
  zip: (files: { name: string; input: Blob }[]) =>
    downloadZip(files.map(({ name, input }) => ({ name, input: input.stream(), size: input.size }))).blob(),
});
export type ZipJobs = typeof jobs;
