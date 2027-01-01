import { Text } from "uireload/components/text";
import { useSettings } from "../../components/hooks";
import { JoinTool } from "../../components/pdf/JoinTool";
import { LimitFields, type SizeLimit } from "../../components/TargetSize";
import { joinedName } from "../../components/workspace/entries";
import { PDF_LIMITS, toBytes } from "../../lib/presets";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.fit;
const DEFAULTS: SizeLimit = { size: 2, unit: "MB" };

export default function FitSize({ tool }: ToolProps) {
  const [limit, set] = useSettings(`${tool.id}-limit`, DEFAULTS);
  const { size, unit } = limit;
  return (
    <JoinTool
      tool={tool}
      runLabel={t.run}
      name={(entries) => joinedName(entries, t.name) + (entries.length === 1 ? "-fitted" : "")}
      target={toBytes(size ?? 0, unit)}
      settings={limit}
      blocked={size ? null : T.compress.limit}
      options={
        <>
          <LimitFields size={size} unit={unit} limits={PDF_LIMITS} onChange={set} />
          <Text size="sm" tone="muted">{T.compress.note}</Text>
        </>
      }
    />
  );
}
