import { ImageTool } from "../../components/image/ImageTool";
import { T } from "../../text/en";
import type { ToolProps } from "../shared";

export default function ConvertImage({ tool }: ToolProps) {
  return (
    <ImageTool tool={tool} runLabel={T.tool.convert.run} suffix="" preview="quality" mustChoose ops={() => []} extraKey="" defaults={{ format: "jpg" }} />
  );
}
