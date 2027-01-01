import { ImageTool } from "../../components/image/ImageTool";
import { useTextBoxes, type TextStyle } from "../../components/image/useTextBoxes";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.meme;
const STYLE: TextStyle = { font: "bold", color: "#ffffff", outline: "#000000", align: "center", capitals: true };
const TOP_AND_BOTTOM = [{ x: 0.04, y: 0.02, width: 0.92, height: 0.2 }, { x: 0.04, y: 0.78, width: 0.92, height: 0.2 }];

export default function MemeGenerator({ tool }: ToolProps) {
  const texts = useTextBoxes(STYLE, TOP_AND_BOTTOM);
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="meme"
      preview="edit"
      ops={texts.ops}
      settings={texts.all}
      blocked={({ active }) => (texts.isEmpty(active) ? t.none : null)}
      stage={({ active }) => texts.stage(active, texts.ops(active))}
      options={({ active }) => texts.options(active)}
    />
  );
}
