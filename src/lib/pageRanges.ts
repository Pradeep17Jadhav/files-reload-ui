/** One group of pages for each part between commas, counted from 0. `null` when the text makes no sense. */
export function parseRanges(text: string, pageCount: number): number[][] | null {
  const parts = text.split(/[,;]/).map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const groups: number[][] = [];
  for (const part of parts) {
    const match = /^(\d+)?\s*(?:([-–—])\s*(\d+)?)?$/.exec(part);
    if (!match || (!match[1] && !match[3])) return null;
    const from = match[1] ? Number(match[1]) : 1;
    const to = match[2] ? (match[3] ? Number(match[3]) : pageCount) : from;
    if (from < 1 || to < 1 || from > pageCount || to > pageCount) return null;
    const step = from <= to ? 1 : -1;
    const group: number[] = [];
    for (let page = from; page !== to + step; page += step) group.push(page - 1);
    groups.push(group);
  }
  return groups;
}

/** The same, as one sorted list without repeats. */
export function parsePages(text: string, pageCount: number): number[] | null {
  const groups = parseRanges(text, pageCount);
  return groups && [...new Set(groups.flat())].sort((a, b) => a - b);
}

/** `[0, 1, 2, 5]` → `1-3, 6`. */
export function formatPages(pages: Iterable<number>): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i]!;
    let end = start;
    while (sorted[i + 1] === end + 1) end = sorted[++i]!;
    out.push(start === end ? `${start + 1}` : `${start + 1}-${end + 1}`);
  }
  return out.join(", ");
}

export function chunkPages(pageCount: number, size: number): number[][] {
  const groups: number[][] = [];
  for (let from = 0; from < pageCount; from += size) {
    groups.push(Array.from({ length: Math.min(size, pageCount - from) }, (_, i) => from + i));
  }
  return groups;
}
