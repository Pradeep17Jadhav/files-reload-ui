import { scaledSize, scaleToSide } from "../../lib/geometry";
import { fromPixels, release, scaledPixels, surface, type Surface } from "./canvas";
import { framed } from "./size";
import { boxMean, channelOf } from "./smooth";

/** Room around a picture. All parts are measured in parts of its shorter side. */
export interface Frame {
  /** Width by height of the result. The missing room goes to both sides. `null` keeps the shape. */
  ratio: number | null;
  margin: number;
  /** How much larger the whole is than it has to be. 2 leaves the picture half as large in it. */
  space?: number;
  /** More room below, as on an instant photo. */
  foot: number;
  /** What fills the room: a color, nothing, or the picture itself, blurred. */
  fill: "color" | "clear" | "blur";
  color: string;
  /** Round corners of the picture. 0.5 makes a square picture a circle. */
  radius: number;
  shadow: boolean;
}

export function frame(source: Surface, op: Frame): Surface {
  const { width, height } = source.canvas;
  const { size, x, y } = framed(op, source.canvas);
  const short = Math.min(width, height);
  const out = surface(size.width, size.height);
  const { ctx } = out;
  if (op.fill === "color") {
    ctx.fillStyle = op.color;
    ctx.fillRect(0, 0, size.width, size.height);
  } else if (op.fill === "blur") {
    const soft = blurred(source);
    const scale = Math.max(size.width / soft.canvas.width, size.height / soft.canvas.height);
    const [w, h] = [soft.canvas.width * scale, soft.canvas.height * scale];
    ctx.drawImage(soft.canvas, (size.width - w) / 2, (size.height - h) / 2, w, h);
    release(soft);
  }
  if (op.radius > 0) {
    source.ctx.globalCompositeOperation = "destination-in";
    source.ctx.beginPath();
    source.ctx.roundRect(0, 0, width, height, short * Math.min(0.5, op.radius));
    source.ctx.fill();
    source.ctx.globalCompositeOperation = "source-over";
  }
  if (op.shadow) {
    ctx.shadowColor = "rgb(0 0 0 / 45%)";
    ctx.shadowBlur = short * 0.05;
    ctx.shadowOffsetY = short * 0.015;
  }
  ctx.drawImage(source.canvas, x, y);
  release(source);
  return out;
}

/** A small and very soft copy, without the edges where a blur would fade out. */
function blurred(source: Surface): Surface {
  const small = scaledSize(source.canvas, scaleToSide(source.canvas, 160));
  const image = scaledPixels(source, small, "#ffffff");
  const radius = Math.max(1, Math.round(Math.max(small.width, small.height) / 18));
  for (let c = 0; c < 3; c++) {
    let values = channelOf(image.data, c);
    for (let round = 0; round < 3; round++) values = boxMean(values, small.width, small.height, radius);
    for (let i = 0; i < values.length; i++) image.data[i * 4 + c] = values[i]!;
  }
  return fromPixels(image);
}
