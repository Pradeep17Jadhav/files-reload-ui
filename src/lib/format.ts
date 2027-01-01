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

/** Seconds as `3:07`, or `1:02:07`. With `parts`, also tenths or hundredths of a second: `3:07.4`. */
export function formatTime(seconds: number, parts = 0): string {
  const unit = 10 ** parts;
  const all = Math.round(seconds * unit);
  const whole = Math.floor(all / unit);
  const two = (value: number) => String(value).padStart(2, "0");
  const [hours, minutes] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60];
  return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(whole % 60)}${parts ? `.${String(all % unit).padStart(parts, "0")}` : ""}`;
}
/** Seconds out of `83.5`, `1:23.5` or `1:02:03`, or `null` for anything else. */
export function parseTime(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!/^(\d+:){0,2}\d+(\.\d*)?$/.test(clean)) return null;
  return clean.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
}

/** Change from one size to another as a whole percentage: 100 → 40 is -60. */
export const percentChange = (before: number, after: number): number =>
  before === 0 ? 0 : Math.round(((after - before) / before) * 100);
