import { Alert } from "uireload/components/alert";
import { ImageTool } from "../../components/image/ImageTool";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

const t = T.tool.metadata;

export default function RemoveMetadata({ tool }: ToolProps) {
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="clean"
      preview="none"
      usesFile
      hide={["metadata"]}
      settings={null}
      adjust={(output) => ({ ...output, removeMetadata: true })}
      options={({ ready }) => {
        const found = ready.some(({ image }) => image.metadata);
        return <Alert size="sm" tone={found ? "warning" : "info"}>{found ? t.found : t.none}</Alert>;
      }}
    />
  );
}
