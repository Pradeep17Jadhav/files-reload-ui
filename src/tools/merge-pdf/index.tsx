import { JoinTool } from "../../components/pdf/JoinTool";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

export default function MergePdf({ tool }: ToolProps) {
  return <JoinTool tool={tool} runLabel={T.tool.merge.run} minFiles={2} name={() => T.tool.merge.name} />;
}
