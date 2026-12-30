import { Alert } from "uireload/components/alert";
import { ImageTool } from "../../components/image/ImageTool";
import { T } from "../../text/en";
import type { ToolProps } from "../shared";

export default function RemoveMetadata({ tool }: ToolProps) {
  return (
    <ImageTool
      tool={tool}
      runLabel={T.tool.metadata.run}
      suffix="clean"
      preview="none"
      usesFile
      hideMetadata
      ops={() => []}
      extraKey=""
      adjust={(output) => ({ ...output, removeMetadata: true })}
      options={({ ready }) => {
        const found = ready.some((entry) => entry.image?.metadata);
        return <Alert size="sm" tone={found ? "warning" : "info"}>{found ? T.tool.metadata.found : T.tool.metadata.none}</Alert>;
      }}
    />
  );
}
