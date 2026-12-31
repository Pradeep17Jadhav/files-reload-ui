/** The average around each point, in the same time for any radius. */
export function boxMean(values: Float32Array, width: number, height: number, radius: number): Float32Array {
  const pass = (from: Float32Array, count: number, length: number, step: number, next: number) => {
    const to = new Float32Array(from.length);
    for (let line = 0; line < count; line++) {
      const start = line * next;
      let [sum, inside] = [0, 0];
      for (let i = -radius; i < length; i++) {
        if (i + radius < length) { sum += from[start + (i + radius) * step]!; inside++; }
        if (i - radius > 0) { sum -= from[start + (i - radius - 1) * step]!; inside--; }
        if (i >= 0) to[start + i * step] = sum / inside;
      }
    }
    return to;
  };
  return pass(pass(values, height, width, 1, width), width, height, width, 1);
}

/** Close to a Gaussian blur, by averaging twice. */
export function soften(values: Float32Array, width: number, height: number, radius: number): Float32Array {
  return radius < 1 ? values : boxMean(boxMean(values, width, height, radius), width, height, radius);
}

/** One channel of a picture, from 0 to 255. */
export function channelOf(data: Uint8ClampedArray, channel: number): Float32Array {
  const out = new Float32Array(data.length / 4);
  for (let i = 0, at = channel; i < out.length; i++, at += 4) out[i] = data[at]!;
  return out;
}

/** The pixels between the pixels of a small map, for a picture that is larger than it. */
export function sampler(values: Float32Array, width: number, height: number, toWidth: number, toHeight: number): (x: number, y: number) => number {
  const [stepX, stepY] = [width / toWidth, height / toHeight];
  return (x, y) => {
    const atX = Math.min(width - 1, Math.max(0, (x + 0.5) * stepX - 0.5));
    const atY = Math.min(height - 1, Math.max(0, (y + 0.5) * stepY - 0.5));
    const [left, top] = [Math.floor(atX), Math.floor(atY)];
    const [partX, partY] = [atX - left, atY - top];
    const one = top * width + left;
    const right = left + 1 < width ? 1 : 0;
    const down = top + 1 < height ? width : 0;
    return (values[one]! * (1 - partX) + values[one + right]! * partX) * (1 - partY) + (values[one + down]! * (1 - partX) + values[one + down + right]! * partX) * partY;
  };
}
