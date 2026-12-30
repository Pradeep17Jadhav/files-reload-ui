/**
 * Runs a small neural network from a TensorFlow Lite file, without the usual engine for it, which is a download of
 * 14 MB and reports its use to Google. Only knows what our face model needs.
 */

interface Tensor {
  /** Batch, height, width, channels, or fewer. */
  shape: number[];
  data: Float32Array;
}

const enum Kind { Add = 0, Concat = 2, Conv = 3, Depthwise = 4, Dequantize = 6, MaxPool = 17, Relu = 19, Reshape = 22, Pad = 34 }

interface Step {
  kind: Kind;
  inputs: number[];
  output: number;
  stride: number;
  relu: boolean;
  /** For joining. */
  axis: number;
}

export interface Model {
  tensors: { shape: number[]; data: Float32Array | Int32Array | null }[];
  steps: Step[];
  input: number;
  outputs: number[];
}

/** From the 16-bit numbers that the weights are stored as. */
function fromHalf(h: number): number {
  const sign = h & 0x8000 ? -1 : 1;
  const exponent = (h >> 10) & 31;
  const fraction = h & 1023;
  if (exponent === 0) return sign * 2 ** -14 * (fraction / 1024);
  return sign * 2 ** (exponent - 15) * (1 + fraction / 1024);
}

/** Reads the file, which is a FlatBuffer: tables that point to their fields. The field numbers are from TensorFlow's schema. */
export function readModel(bytes: ArrayBuffer): Model {
  const v = new DataView(bytes);
  const field = (table: number, index: number): number => {
    const names = table - v.getInt32(table, true);
    const at = 4 + index * 2;
    const offset = at < v.getUint16(names, true) ? v.getUint16(names + at, true) : 0;
    return offset ? table + offset : 0;
  };
  const follow = (at: number) => (at ? at + v.getUint32(at, true) : 0);
  const list = (table: number, index: number) => {
    const at = follow(field(table, index));
    return at ? { length: v.getUint32(at, true), at: at + 4 } : { length: 0, at: 0 };
  };
  const tables = (table: number, index: number) => {
    const { length, at } = list(table, index);
    return Array.from({ length }, (_, i) => follow(at + i * 4));
  };
  const numbers = (table: number, index: number) => {
    const { length, at } = list(table, index);
    return Array.from({ length }, (_, i) => v.getInt32(at + i * 4, true));
  };
  const small = (table: number, index: number) => { const at = field(table, index); return at ? v.getInt8(at) : 0; };
  const number = (table: number, index: number) => { const at = field(table, index); return at ? v.getInt32(at, true) : 0; };

  const root = v.getUint32(0, true);
  const kinds = tables(root, 1).map((code) => Math.max(small(code, 0), number(code, 3)));
  const graph = tables(root, 2)[0]!;
  const buffers = tables(root, 4);
  const tensors = tables(graph, 0).map((table): Model["tensors"][number] => {
    const { length, at } = list(buffers[number(table, 2)]!, 0);
    const shape = numbers(table, 0);
    if (!length) return { shape, data: null };
    if (small(table, 1) === 1) return { shape, data: Float32Array.from({ length: length / 2 }, (_, i) => fromHalf(v.getUint16(at + i * 2, true))) };
    return { shape, data: Int32Array.from({ length: length / 4 }, (_, i) => v.getInt32(at + i * 4, true)) };
  });
  const steps = tables(graph, 3).map((table): Step => {
    const kind = kinds[number(table, 0)] as Kind;
    const options = follow(field(table, 4));
    const has = kind === Kind.Conv || kind === Kind.Depthwise || kind === Kind.MaxPool;
    const activation = { [Kind.Add]: 0, [Kind.Conv]: 3, [Kind.Depthwise]: 4 }[kind as number];
    return {
      kind, inputs: numbers(table, 1), output: numbers(table, 2)[0]!,
      stride: has ? number(options, 1) : 1,
      relu: activation !== undefined && options !== 0 && small(options, activation) === 1,
      axis: kind === Kind.Concat ? number(options, 0) : 0,
    };
  });
  return { tensors, steps, input: numbers(graph, 1)[0]!, outputs: numbers(graph, 2) };
}

/** How far a window starts outside the picture, so that every step of it is covered evenly. */
const before = (size: number, out: number, kernel: number, stride: number) => Math.max(0, (out - 1) * stride + kernel - size) >> 1;

function convolve(input: Tensor, weights: Tensor, bias: Float32Array, shape: number[], stride: number): Float32Array {
  const [, inH, inW, inC] = input.shape as [number, number, number, number];
  const [, outH, outW, outC] = shape as [number, number, number, number];
  const [, kh, kw] = weights.shape as [number, number, number];
  const top = before(inH, outH, kh, stride);
  const left = before(inW, outW, kw, stride);
  const from = input.data;
  const w = weights.data;
  const out = new Float32Array(outH * outW * outC);
  for (let y = 0, o = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      for (let c = 0; c < outC; c++, o++) {
        let sum = bias[c]!;
        for (let ky = 0; ky < kh; ky++) {
          const sy = y * stride - top + ky;
          if (sy < 0 || sy >= inH) continue;
          for (let kx = 0; kx < kw; kx++) {
            const sx = x * stride - left + kx;
            if (sx < 0 || sx >= inW) continue;
            let i = (sy * inW + sx) * inC;
            let k = ((c * kh + ky) * kw + kx) * inC;
            for (const end = i + inC; i < end; i++, k++) sum += from[i]! * w[k]!;
          }
        }
        out[o] = sum;
      }
    }
  }
  return out;
}

/** The same for each channel on its own. */
function depthwise(input: Tensor, weights: Tensor, bias: Float32Array, shape: number[], stride: number): Float32Array {
  const [, inH, inW, channels] = input.shape as [number, number, number, number];
  const [, outH, outW] = shape as [number, number, number];
  const [, kh, kw] = weights.shape as [number, number, number];
  const top = before(inH, outH, kh, stride);
  const left = before(inW, outW, kw, stride);
  const out = new Float32Array(outH * outW * channels);
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const o = (y * outW + x) * channels;
      for (let c = 0; c < channels; c++) out[o + c] = bias[c]!;
      for (let ky = 0; ky < kh; ky++) {
        const sy = y * stride - top + ky;
        if (sy < 0 || sy >= inH) continue;
        for (let kx = 0; kx < kw; kx++) {
          const sx = x * stride - left + kx;
          if (sx < 0 || sx >= inW) continue;
          const i = (sy * inW + sx) * channels;
          const k = (ky * kw + kx) * channels;
          for (let c = 0; c < channels; c++) out[o + c]! += input.data[i + c]! * weights.data[k + c]!;
        }
      }
    }
  }
  return out;
}

/** Halves the width and the height, keeping the largest of each four. */
function halve(input: Tensor, shape: number[]): Float32Array {
  const [, , inW, channels] = input.shape as [number, number, number, number];
  const [, outH, outW] = shape as [number, number, number];
  const out = new Float32Array(outH * outW * channels);
  for (let y = 0, o = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const i = (y * 2 * inW + x * 2) * channels;
      const j = i + inW * channels;
      for (let c = 0; c < channels; c++, o++) {
        out[o] = Math.max(input.data[i + c]!, input.data[i + channels + c]!, input.data[j + c]!, input.data[j + channels + c]!);
      }
    }
  }
  return out;
}

/** Adds empty channels at the end. */
function widen(input: Tensor, shape: number[]): Float32Array {
  const from = input.shape[3]!;
  const to = shape[3]!;
  const out = new Float32Array(shape.reduce((a, b) => a * b));
  for (let i = 0, o = 0; i < input.data.length; i += from, o += to) out.set(input.data.subarray(i, i + from), o);
  return out;
}

export function runModel(model: Model, data: Float32Array): Float32Array[] {
  const values = model.tensors.map(({ shape, data: fixed }) => ({ shape, data: fixed as Float32Array }));
  values[model.input] = { shape: values[model.input]!.shape, data };
  for (const { kind, inputs, output, stride, relu } of model.steps) {
    const [a, b, c] = inputs.map((i) => values[i]!) as [Tensor, Tensor, Tensor];
    const { shape } = values[output]!;
    let out: Float32Array;
    switch (kind) {
      case Kind.Dequantize:
      case Kind.Reshape: out = a.data; break;
      case Kind.Add: out = a.data.map((value, i) => value + b.data[i]!); break;
      case Kind.Conv: out = convolve(a, b, c.data, shape, stride); break;
      case Kind.Depthwise: out = depthwise(a, b, c.data, shape, stride); break;
      case Kind.MaxPool: out = halve(a, shape); break;
      case Kind.Pad: out = widen(a, shape); break;
      case Kind.Relu: out = a.data.map((value) => Math.max(0, value)); break;
      case Kind.Concat:
        // Only ever along the first side that is longer than one, so the parts just follow each other.
        out = new Float32Array(a.data.length + b.data.length);
        out.set(a.data);
        out.set(b.data, a.data.length);
        break;
    }
    if (relu) for (let i = 0; i < out.length; i++) if (out[i]! < 0) out[i] = 0;
    values[output] = { shape, data: out };
  }
  return model.outputs.map((i) => values[i]!.data);
}
