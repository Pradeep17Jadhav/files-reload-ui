import { JoinTool } from "../../components/pdf/JoinTool";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

export default function MergePdf({ tool }: ToolProps) {
  return <JoinTool tool={tool} runLabel={TOOL.merge.run} minFiles={2} name={() => TOOL.merge.name} />;
}
