import { Avatar } from "uireload/components/avatar";
import { PageHeader } from "uireload/components/page-header";
import { TONES, type ToolMeta } from "../tools/registry";
import { PrivacyBadge } from "./PrivacyBadge";

/** The name of a tool, what it does, and the promise. */
export const ToolHead = ({ tool }: { tool: ToolMeta }) => (
  <PageHeader
    className="tool-head"
    size="sm"
    media={<Avatar className="tool-icon" shape="rounded" size="sm" tone={TONES[tool.group]} aria-hidden="true">{tool.icon}</Avatar>}
    title={tool.name}
    description={tool.description}
    actions={<PrivacyBadge />}
  />
);
