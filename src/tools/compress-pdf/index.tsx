import { Callout } from "uireload/components/callout";
import { RadioGroup } from "uireload/components/radio-group";
import { useSettings } from "../../components/hooks";
import { TargetSize } from "../../components/TargetSize";
import { PdfViewer } from "../../components/pdf/PdfViewer";
import { Workspace } from "../../components/workspace/Workspace";
import type { CompressLevel, PdfOutput } from "../../engines/pdf/types";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, toBytes, type ToolProps } from "../shared";

const t = T.compress;

export default function CompressPdf({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { mode: "quality" as "quality" | "target", level: "balanced" as CompressLevel, size: 2 as number | null, unit: "MB" as "KB" | "MB" });
  return (
    <Workspace
      tool={tool}
      runLabel={T.tool.compress.run}
      optionsKey={JSON.stringify(settings)}
      blocked={() => (settings.mode === "target" && !settings.size ? t.limit : null)}
      stage={({ active }) => <PdfViewer key={active!.work.id} file={active!.work.file} sizes={active!.pdf!.sizes} />}
      options={() => (
        <>
          <TargetSize settings={settings} onChange={set} />
          {settings.mode === "quality" && (
            <RadioGroup variant="card" label={t.level} value={settings.level} onValueChange={(level) => level && set({ level: level as CompressLevel })}
              options={[
                { value: "light", label: t.light, description: t.lightHelp },
                { value: "balanced", label: t.balanced, description: t.balancedHelp },
                { value: "strong", label: t.strong, description: t.strongHelp },
              ]} />
          )}
          <Callout>{t.note}</Callout>
        </>
      )}
      each={async (entry, context) => {
        const target = settings.mode === "target" ? toBytes(settings.size!, settings.unit) : null;
        const { blob, notes } = await runPdf<PdfOutput>("compress", { file: entry.work.file, level: settings.level, target }, { ...context, size: entry.work.size });
        return [pdfOut(entry, "compressed", blob, notes, true)];
      }}
    />
  );
}
