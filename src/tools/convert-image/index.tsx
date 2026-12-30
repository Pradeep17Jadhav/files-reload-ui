import { ImageTool } from "../../components/image/ImageTool";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

export default function ConvertImage({ tool }: ToolProps) {
  return <ImageTool tool={tool} runLabel={T.tool.convert.run} suffix="" preview="quality" mustChoose settings={null} defaults={{ format: "jpg" }} />;
}
