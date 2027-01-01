import { useBlobUrl } from "../../components/hooks";
import { SYSTEM_FONT } from "../../engines/fonts";
import type { Ink } from "../../engines/pdf/invoice";
import { TOOL } from "../../text/tools";

const t = TOOL.invoice;

/** The pages as they are in the PDF, drawn from the same list, so that no PDF reader has to be loaded. */
export function Pages({ pages, logo }: { pages: readonly (readonly Ink[])[]; logo: Blob | null }) {
  const url = useBlobUrl(logo);
  return (
    <div className="invoice-pages" tabIndex={0} role="region" aria-label={t.preview}>
      {pages.map((inks, i) => (
        <svg key={i} viewBox="0 0 595.28 841.89" aria-label={t.page(i + 1)}>
          {inks.map((ink, k) => {
            switch (ink.kind) {
              case "line": return <rect key={k} x={ink.x} y={ink.y - 0.3} width={ink.width} height={0.6} fill={ink.color} />;
              case "box": return <rect key={k} x={ink.x} y={ink.y} width={ink.width} height={ink.height} fill={ink.color} />;
              case "logo": return url && <image key={k} href={url} x={ink.x} y={ink.y} width={ink.width} height={ink.height} />;
              case "text": return (
                // As wide as in the PDF, whatever the letters of this device are like.
                <text key={k} x={ink.x} y={ink.y} fontSize={ink.size} fontWeight={ink.bold ? 700 : 400} fill={ink.color} xmlSpace="preserve"
                  {...(ink.picture ? { style: { fontFamily: SYSTEM_FONT } } : ink.width > 0 ? { textLength: ink.width, lengthAdjust: "spacingAndGlyphs" } : {})}>{ink.text}</text>
              );
            }
          })}
        </svg>
      ))}
    </div>
  );
}
