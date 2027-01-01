/** `photo.final.jpg` → `photo.final`. A leading dot is part of the name. */
export function baseName(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

/** `photo.jpg` + `resized` + `webp` → `photo-resized.webp`. */
export const outName = (name: string, suffix: string, extension: string): string =>
  `${baseName(name)}${suffix ? `-${suffix}` : ""}.${extension}`;

/** Makes every name in a list different, for a ZIP: `a.jpg`, `a (2).jpg`. */
export function uniqueNames(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let candidate = name;
    for (let n = 2; used.has(candidate.toLowerCase()); n++) {
      const base = baseName(name);
      candidate = `${base} (${n})${name.slice(base.length)}`;
    }
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

/** `7` of `120` → `007`, so that files are in order by name. */
export const padNumber = (n: number, total: number): string => String(n).padStart(String(total).length, "0");

/** For a file that is made from one page, counted from 0: `page-007`. */
export const pageSuffix = (page: number, total: number): string => `page-${padNumber(page + 1, total)}`;

/** MKV files are opened as WebM, but keep their own ending. */
export const videoEnding = (name: string, kind: string): string => (kind === "webm" && /\.mkv$/i.test(name) ? "mkv" : /\.m4v$/i.test(name) ? "m4v" : kind);
