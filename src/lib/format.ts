export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 999.5 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}

/** Change from one size to another as a whole percentage: 100 → 40 is -60. */
export const percentChange = (before: number, after: number): number =>
  before === 0 ? 0 : Math.round(((after - before) / before) * 100);
