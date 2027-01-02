import { beforeAll, expect, test } from "vitest";
import { colorsAt, fewerColors } from "../../src/engines/image/fewerColors";

beforeAll(() => {
  // Node has none.
  globalThis.ImageData ??= class {
    data: Uint8ClampedArray;
    constructor(public width: number, public height: number) { this.data = new Uint8ClampedArray(width * height * 4); }
  } as unknown as typeof ImageData;
});

const draw = (width: number, height: number, color: (x: number, y: number) => number[]): ImageData => {
  const image = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) image.data.set(color(i % width, Math.floor(i / width)), i * 4);
  return image;
};
const colorsIn = ({ data }: ImageData) => new Set(new Uint32Array(data.buffer)).size;
const averageOff = (a: ImageData, b: ImageData) => a.data.reduce((sum, value, i) => sum + Math.abs(value - b.data[i]!), 0) / a.data.length;

test("a lower quality keeps fewer colors", () => {
  expect([99, 75, 62, 49, 10].map(colorsAt)).toEqual([256, 256, 128, 64, 8]);
});

test("a photo gets few colors and stays close to what it was", async () => {
  const photo = draw(200, 150, (x, y) => [x, y, (x * y) % 256 >> 1, 255]);
  const few = await fewerColors(photo, 256);
  expect(colorsIn(few)).toBeLessThanOrEqual(256);
  expect(averageOff(photo, few)).toBeLessThan(6);
  expect(few.data.every((value, i) => i % 4 !== 3 || value === 255)).toBe(true);
});

test("clear parts stay clear, soft edges stay soft, and a large area keeps its exact color", async () => {
  const logo = draw(200, 100, (x, y) => (x < 50 ? [0, 0, 0, 0] : x < 100 ? [184, 15, 110, (x - 50) * 5] : x < 150 ? [250, 251, 253, 255] : [x + y, y, x, 255]));
  const few = await fewerColors(logo, 64);
  expect(colorsIn(few)).toBeLessThanOrEqual(64);
  const at = (x: number, y: number) => [...few.data.subarray((y * 200 + x) * 4, (y * 200 + x) * 4 + 4)];
  expect(at(10, 50)).toEqual([0, 0, 0, 0]);
  // Away from the edge, where the mistakes of the soft part have run out.
  expect(at(140, 50)).toEqual([250, 251, 253, 255]);
  const soft = Array.from({ length: 100 }, (_, y) => at(75, y)[3]!).reduce((a, b) => a + b) / 100;
  expect(Math.abs(soft - 125)).toBeLessThan(15);
});

test("a drawing with few colors is not touched, and a clear picture works", async () => {
  const drawing = draw(20, 20, (x) => (x < 10 ? [1, 2, 3, 255] : [200, 100, 50, 128]));
  expect(await fewerColors(drawing, 8)).toBe(drawing);
  const clear = draw(40, 40, (x, y) => [x, y, 0, 0]);
  expect((await fewerColors(clear, 8)).data.every((value) => value === 0)).toBe(true);
});
