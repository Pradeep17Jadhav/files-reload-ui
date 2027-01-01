import { Callout } from "uireload/components/callout";
import { ChoiceRadios } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { PdfTool } from "../../components/pdf/PdfTool";
import { TargetSize, type TargetSettings } from "../../components/TargetSize";
import type { CompressLevel } from "../../engines/pdf/types";
import { PDF_LIMITS, toBytes } from "../../lib/presets";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.compress;
const DEFAULTS: TargetSettings & { level: CompressLevel } = { mode: "quality", level: "balanced", size: 2, unit: "MB" };

export default function CompressPdf({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { mode, level, size, unit } = settings;
  return (
    <PdfTool
      tool={tool}
      runLabel={TOOL.compress.run}
      suffix="compressed"
      compare
      settings={settings}
      blocked={() => (mode === "target" && !size ? t.limit : null)}
      make={({ work: { file } }, run) => runPdf("compress", { file, level, target: mode === "target" && size ? toBytes(size, unit) : null }, run)}
      options={() => (
        <>
          <TargetSize limits={PDF_LIMITS} settings={settings} onChange={set} />
          {mode === "quality" && (
            <ChoiceRadios look="cards" label={t.level} value={level} onChange={(next) => set({ level: next })}
              options={[
                { value: "light", label: t.light, description: t.lightHelp },
                { value: "balanced", label: t.balanced, description: t.balancedHelp },
                { value: "strong", label: t.strong, description: t.strongHelp },
              ]} />
          )}
          <Callout>{t.note}</Callout>
        </>
      )}
    />
  );
}
