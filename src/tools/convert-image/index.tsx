import { ImageTool } from "../../components/image/ImageTool";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

export default function ConvertImage({ tool }: ToolProps) {
  return <ImageTool tool={tool} runLabel={TOOL.convert.run} suffix="" preview="quality" mustChoose settings={null} defaults={{ format: "jpg" }} />;
}
