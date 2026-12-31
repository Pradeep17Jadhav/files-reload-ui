/** A color, as red, green and blue from 0 to 255. */
export type Rgb = readonly [red: number, green: number, blue: number];

export type ColorFormat = "hex" | "rgb" | "hsl";

export const hexOf = (color: Rgb): string => `#${color.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

function hslOf(color: Rgb): [hue: number, saturation: number, light: number] {
  const [r, g, b] = color.map((value) => value / 255) as [number, number, number];
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [light, range] = [(most + least) / 2, most - least];
  if (!range) return [0, 0, Math.round(light * 100)];
  const hue = most === r ? ((g - b) / range + 6) % 6 : most === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [Math.round(hue * 60) % 360, Math.round((range / (1 - Math.abs(2 * light - 1))) * 100), Math.round(light * 100)];
}

/** The color as CSS writes it. */
export function writeColor(color: Rgb, format: ColorFormat): string {
  if (format === "hex") return hexOf(color);
  if (format === "rgb") return `rgb(${color.map(Math.round).join(", ")})`;
  const [hue, saturation, light] = hslOf(color);
  return `hsl(${hue}, ${saturation}%, ${light}%)`;
}

const distance = (a: Rgb, b: Rgb): number => (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11;

/** The main colors of a picture, the most common ones first. Pixels that are mostly clear do not count. */
export function mainColors(data: Uint8ClampedArray, count: number): Rgb[] {
  // Similar colors together, by the first four bits of each part.
  const bins = new Map<number, [n: number, r: number, g: number, b: number]>();
  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3]! < 128) continue;
    const key = ((data[at]! >> 4) << 8) | ((data[at + 1]! >> 4) << 4) | (data[at + 2]! >> 4);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0]++;
    for (let c = 0; c < 3; c++) bin[c + 1]! += data[at + c]!;
    bins.set(key, bin);
  }
  const colors = [...bins.values()].map(([n, r, g, b]) => ({ n, color: [r / n, g / n, b / n] as Rgb })).sort((a, b) => b.n - a.n);
  if (!colors.length) return [];

  // Each next one is common, and far from those before it.
  const centers: Rgb[] = [colors[0]!.color];
  while (centers.length < Math.min(count, colors.length)) {
    const worth = ({ n, color }: (typeof colors)[number]) => Math.sqrt(n) * Math.min(...centers.map((center) => distance(center, color)));
    const next = colors.reduce((best, bin) => (worth(bin) > worth(best) ? bin : best));
    if (worth(next) <= 0) break;
    centers.push(next.color);
  }
  let groups: { n: number; color: Rgb }[] = [];
  for (let round = 0; round < 6; round++) {
    const sums = centers.map(() => [0, 0, 0, 0] as [number, number, number, number]);
    for (const { n, color } of colors) {
      let best = 0;
      for (let i = 1; i < centers.length; i++) if (distance(centers[i]!, color) < distance(centers[best]!, color)) best = i;
      const group = sums[best]!;
      group[0] += n;
      for (let c = 0; c < 3; c++) group[c + 1]! += color[c]! * n;
    }
    groups = sums.map(([n, r, g, b], i) => ({ n, color: n ? [r / n, g / n, b / n] : centers[i]! }));
    groups.forEach(({ color }, i) => { centers[i] = color; });
  }
  return groups.filter(({ n }) => n > 0).sort((a, b) => b.n - a.n).map(({ color }) => color.map(Math.round) as unknown as Rgb);
}
