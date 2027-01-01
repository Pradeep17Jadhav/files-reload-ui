import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import { ChoiceButtons, ChoiceRadios, choicesOf, SliderField } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { ComposeTool } from "../../components/image/ComposeTool";
import { joinPictures, type JoinSettings } from "../../lib/arrange";
import { Pair } from "../../components/layout";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.join;
const DEFAULTS: JoinSettings = { direction: "down", match: true, align: "center", gap: 0, edge: false, radius: 0 };

export default function JoinImages({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { direction, match, align, gap, edge, radius } = settings;
  return (
    <ComposeTool
      tool={tool}
      runLabel={t.run}
      name={t.name}
      minFiles={2}
      settings={settings}
      compose={(entries) => joinPictures(entries.map(({ image }) => image), settings)}
      options={() => (
        <>
          <Text size="sm" tone="muted">{t.hint}</Text>
          <ChoiceRadios look="row" label={t.direction} value={direction} onChange={(next) => set({ direction: next })} options={[{ value: "down", label: t.down }, { value: "across", label: t.across }]} />
          <ChoiceRadios look="row" label={t.size} value={match ? "match" : "keep"} onChange={(next) => set({ match: next === "match" })} options={[{ value: "match", label: t.match }, { value: "keep", label: t.keep }]} />
          {!match && <ChoiceButtons size="sm" label={t.align} value={align} options={choicesOf(t.aligns)} onChange={(next) => set({ align: next })} />}
          <Pair>
            <SliderField label={t.gap} min={0} max={20} unit="%" value={gap} onChange={(next) => set({ gap: next })} />
            <SliderField label={t.radius} min={0} max={50} unit="%" value={radius} onChange={(next) => set({ radius: next })} />
          </Pair>
          {gap > 0 && <Switch label={t.edge} checked={edge} onCheckedChange={(next) => set({ edge: next })} />}
        </>
      )}
    />
  );
}
