import { useEffect, useState } from "react";
import { CopyButton } from "uireload/components/copy-button";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import { ColorField, SliderField } from "../../components/fields";
import { useBlobUrl, useDebounced, useRestart } from "../../components/hooks";
import type { ImageEntry, OutFile } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { ALPHA_FORMATS } from "../../engines/image/types";
import { MIME } from "../../lib/fileType";
import { plainOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { runImage } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import type { ToolProps } from "../registry";

const t = T.tool.favicon;

interface Look {
  /** Room around the picture, in percent of the side. */
  margin: number;
  color: string;
  /** The color is behind every icon, not only behind those that must have one. */
  filled: boolean;
  name: string;
}

interface Icon {
  file: string;
  size: number;
  /** Phones cut these into a shape or show them on black, so they need a color behind them. */
  solid?: true;
  /** Android can cut away up to a fifth on each side. */
  safe?: true;
}
const ICONS: readonly Icon[] = [
  ...[16, 32, 48, 96].map((size) => ({ file: `favicon-${size}x${size}.png`, size })),
  { file: "apple-touch-icon.png", size: 180, solid: true },
  { file: "icon-192.png", size: 192 },
  { file: "icon-512.png", size: 512 },
  { file: "icon-maskable-512.png", size: 512, solid: true, safe: true },
];
const ICO = { file: "favicon.ico", size: 256, inside: [16, 32, 48] };

const SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon-96x96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
`;
const manifest = ({ name, color }: Look): string => `${JSON.stringify({
  name, short_name: name,
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
  theme_color: color, background_color: color, display: "standalone",
}, null, 2)}\n`;

async function draw({ work }: ImageEntry, { size, solid, safe }: Icon, { margin, color, filled }: Look, run: RunOptions & { preview?: boolean }, icoSizes?: number[]): Promise<Blob> {
  // A drawing has no pixels of its own, so it is drawn at the size of the icon.
  const origin = work.origin ?? { ...plainOrigin(work), ...(work.kind === "svg" ? { svgWidth: size * 2 } : {}) };
  const { blob } = await runImage({
    origin,
    ops: [{ type: "square", size, margin: Math.max(margin / 100, safe ? 0.12 : 0), color: solid || filled ? color : null }],
    output: { format: icoSizes ? "ico" : ALPHA_FORMATS[0]!, quality: 100, background: null, removeMetadata: true, icoSizes },
  }, run);
  return blob;
}

export default function FaviconGenerator({ tool }: ToolProps) {
  const [look, setLook] = useState<Look>({ margin: 0, color: "#ffffff", filled: false, name: "" });
  const set = (patch: Partial<Look>) => setLook((now) => ({ ...now, ...patch }));
  return (
    <Workspace<ImageEntry>
      tool={tool}
      runLabel={t.run}
      settings={look}
      stage={({ active }) => <IconScene key={active.work.id} entry={active} look={look} />}
      options={({ active: { image, work } }) => (
        <>
          {work.kind !== "svg" && Math.max(image.width, image.height) < 512 && <Text size="sm" tone="muted">{t.small}</Text>}
          <SliderField label={t.margin} min={0} max={30} unit="%" value={look.margin} onChange={(margin) => set({ margin })} />
          <ColorField label={t.color} value={look.color} swatches={["#ffffff", "#000000", "#0d7a5f", "#1d4ed8"]} helperText={t.colorHelp} onChange={(color) => set({ color })} />
          <Switch label={t.filled} checked={look.filled} onCheckedChange={(filled) => set({ filled })} />
          <Textbox fullWidth label={t.name} autoComplete="off" maxLength={45} value={look.name} onValueChange={(name) => set({ name })} />
          <Text size="sm" tone="muted">{t.snippet}</Text>
          <CopyButton fullWidth display="button" variant="outline" label={t.copy} value={SNIPPET} />
        </>
      )}
      each={async (entry, { signal, onProgress }) => {
        const files: OutFile[] = [{ name: ICO.file, kind: "ico", blob: await draw(entry, ICO, look, { signal }, ICO.inside) }];
        for (const icon of ICONS) {
          files.push({ name: icon.file, kind: "png", blob: await draw(entry, icon, look, { signal }) });
          onProgress(files.length / (ICONS.length + 1));
        }
        return [
          ...files,
          { name: "site.webmanifest", kind: "json", blob: new Blob([manifest(look)], { type: MIME.json }) },
          { name: "add-to-your-site.html", kind: "html", blob: new Blob([SNIPPET], { type: MIME.html }) },
        ];
      }}
    />
  );
}

/** The icons in the places where people will see them. */
function IconScene({ entry, look }: { entry: ImageEntry; look: Look }) {
  const [blobs, setBlobs] = useState<{ tab: Blob; apple: Blob; android: Blob } | null>(null);
  const settled = useDebounced(look, 200);
  const restart = useRestart();
  useEffect(() => {
    const options = { signal: restart(), preview: true };
    const [apple, android] = [ICONS.find(({ size }) => size === 180)!, ICONS.find(({ safe }) => safe)!];
    void Promise.all([draw(entry, { file: "", size: 64 }, settled, options), draw(entry, apple, settled, options), draw(entry, { ...android, size: 192 }, settled, options)])
      .then(([tab, onApple, onAndroid]) => setBlobs({ tab, apple: onApple, android: onAndroid }), () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.work.file, settled]);
  const [tab, apple, android] = [useBlobUrl(blobs?.tab), useBlobUrl(blobs?.apple), useBlobUrl(blobs?.android)];
  const name = look.name || t.yourSite;
  return (
    <figure className="preview">
      <div className="preview-box icon-scene">
        <div className="icon-tab">{tab && <img src={tab} alt={t.inTab} width={16} height={16} />}<span>{name}</span></div>
        <ul className="icon-homes">
          <li>{apple && <img className="apple" src={apple} alt="" />}{t.onApple}</li>
          <li>{android && <img className="android" src={android} alt="" />}{t.onAndroid}</li>
        </ul>
      </div>
    </figure>
  );
}
