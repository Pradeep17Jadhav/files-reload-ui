import { ActionCard } from "uireload/components/action-card";
import { Grid } from "uireload/components/grid";
import { SectionHeader } from "uireload/components/section-header";
import type { FileGroup } from "../lib/fileType";
import { T } from "../text/en";
import { TOOLS, TOPICS, toolPath, type ToolMeta } from "../tools/registry";
import { RouterLink } from "./RouterLink";

/** Tools to open, as cards. */
export function Cards({ tools, onOpen }: { tools: readonly ToolMeta[]; onOpen?: () => void }) {
  return (
    <Grid as="ul" container minItemWidth="min(100%, 16rem)" spacing={1.5} className="tool-grid">
      {tools.map((tool) => (
        <Grid as="li" key={tool.id}>
          <ActionCard
            className="tool-card"
            classNames={{ icon: "tool-icon" }}
            title={tool.name}
            description={tool.description}
            icon={tool.icon}
            href={toolPath(tool)}
            linkComponent={RouterLink}
            arrow={false}
            tone={tool.group === "pdf" ? "primary" : "secondary"}
            {...(onOpen ? { onClick: onOpen } : {})}
          />
        </Grid>
      ))}
    </Grid>
  );
}

/** All tools of a group, in sections by what people come to do. */
export function Topics({ group }: { group: FileGroup }) {
  return TOPICS[group].map((topic) => (
    <section key={topic} aria-labelledby={topic} className="topic" data-group={group}>
      <SectionHeader className="topic-head" titleId={topic} title={T.topics[topic].title} description={T.topics[topic].text} />
      <Cards tools={TOOLS.filter((tool) => tool.topic === topic)} />
    </section>
  ));
}
