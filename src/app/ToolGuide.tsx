import { Accordion } from "uireload/components/accordion";
import { Breadcrumbs } from "uireload/components/breadcrumbs";
import { KeyValueList } from "uireload/components/key-value-list";
import { StepCards } from "uireload/components/step-cards";
import { Text } from "uireload/components/text";
import type { Guide } from "../tools/guide";
import { T } from "../text/en";
import { groupPath, TOOLS, type ToolMeta } from "../tools/registry";
import { RouterLink } from "./RouterLink";
import { Cards } from "./ToolCards";

/** How a tool is used, what it takes, and what people ask about it. */
export const GuideText = ({ guide }: { guide: Guide }) => (
  <>
    <section>
      <Text variant="h2" size="lg">{guide.how}</Text>
      <StepCards titleAs="p" columns={guide.steps.length === 4 ? 4 : 3} items={guide.steps.map((title) => ({ title }))} />
    </section>
    <div className="guide-parts">
      <section>
        <Text variant="h2" size="lg">{T.guide.questions}</Text>
        {/* Never `lazy`: closed answers have to be in the HTML, where search engines read them. */}
        <Accordion selectionMode="multiple" defaultValue={[guide.questions[0]![0]]} items={guide.questions.map(([ask, answer]) => ({ id: ask, title: ask, children: <p>{answer}</p> }))} />
      </section>
      <section>
        <Text variant="h2" size="lg">{T.guide.facts}</Text>
        <KeyValueList layout="stacked" dividers items={guide.facts.map(([label, value]) => ({ label, value }))} />
      </section>
    </div>
  </>
);

/** Below a tool, for as long as nobody works with it. */
export function ToolGuide({ tool, guide }: { tool: ToolMeta; guide: Guide }) {
  return (
    <div className="page guide">
      <Breadcrumbs size="sm" linkComponent={RouterLink} items={[
        { id: "home", label: T.guide.home, href: "/" },
        { id: tool.group, label: T.groups[tool.group], href: groupPath(tool.group) },
        { id: tool.id, label: tool.name },
      ]} />
      <GuideText guide={guide} />
      <section>
        <Text variant="h2" size="lg">{T.guide.related}</Text>
        <Cards tools={guide.related.flatMap((id) => TOOLS.filter((each) => each.id === id))} />
      </section>
    </div>
  );
}
