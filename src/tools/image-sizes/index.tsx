import { useState, type CSSProperties } from "react";
import { ChoiceRadios } from "../../components/fields";
import { useBlobUrl, useSettings } from "../../components/hooks";
import { ImageTool, type Version } from "../../components/image/ImageTool";
import { SizePicker } from "../../components/SizePicker";
import { StageFigure } from "../../components/Stage";
import type { ImageEntry } from "../../components/workspace/entries";
import { boxOps, sizeAfter, type BoxFit } from "../../engines/image/size";
import { sizeName, sizeNamed } from "../../lib/sizes";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

const t = T.tool.sizes;
interface Settings {
  sizes: string[];
  fit: Exclude<BoxFit, "exact">;
}
const DEFAULTS: Pick<Settings, "sizes"> = { sizes: ["16x16", "32x32", "128x128", "512x512"] };

export default function ImageSizes({ tool }: ToolProps) {
  const [{ sizes }, set] = useSettings(tool.id, DEFAULTS);
  /** Not remembered, since one of them cuts something off. */
  const [fit, setFit] = useState<Settings["fit"]>("pad");
  const settings: Settings = { sizes, fit };
  const versions = ({ image }: ImageEntry): Version[] => sizes.map((name) => {
    const ops = boxOps(image, sizeNamed(name), fit);
    return { suffix: sizeName(sizeAfter(image, ops)), ops };
  });
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run(sizes.length)}
      suffix=""
      preview="none"
      makesClear={fit === "pad"}
      settings={settings}
      versions={versions}
      blocked={() => (sizes.length ? null : t.none)}
      stage={({ active }) => <Sheet entry={active} settings={settings} />}
      options={() => (
        <>
          <SizePicker value={sizes} onChange={(next) => set({ sizes: next })} />
          <ChoiceRadios label={t.fit} value={fit} onChange={(next) => setFit(next)}
            options={[{ value: "pad", label: T.tool.resize.fits.pad }, { value: "cover", label: T.tool.resize.fits.cover }, { value: "inside", label: T.tool.resize.fits.inside }]} />
        </>
      )}
    />
  );
}

/** Every size beside the others, small ones at their real size. */
function Sheet({ entry: { image }, settings: { sizes, fit } }: { entry: ImageEntry; settings: Settings }) {
  const src = useBlobUrl(image.preview);
  return (
    <StageFigure>
      <ul className="preview-box size-sheet">
        {sizes.map((name) => {
          const size = sizeAfter(image, boxOps(image, sizeNamed(name), fit));
          return (
            <li key={name}>
              {src && <img className="checker" src={src} alt="" style={{ "--width": `${size.width}px`, aspectRatio: size.width / size.height, objectFit: fit === "cover" ? "cover" : "contain" } as CSSProperties} />}
              <span>{size.width} × {size.height}</span>
            </li>
          );
        })}
      </ul>
    </StageFigure>
  );
}
