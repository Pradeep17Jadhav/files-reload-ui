import { useDeferredValue, useState } from "react";
import { EmptyState } from "uireload/components/empty-state";
import { Link } from "uireload/components/link";
import { SearchField } from "uireload/components/search-field";
import { SectionHeader } from "uireload/components/section-header";
import { PrivacyBadge } from "../components/PrivacyBadge";
import { T } from "../text/en";
import { GROUPS, groupPath, searchTools, toolsOf, type ToolGroup } from "../tools/registry";
import { RouterLink } from "./RouterLink";
import { Cards, Topics } from "./ToolCards";

/** All tools of one kind. */
function GroupPage({ group }: { group: ToolGroup }) {
  const [text, setText] = useState("");
  const query = useDeferredValue(text).trim();
  const words = T.group[group];
  const found = searchTools(query).filter((tool) => tool.group === group);
  return (
    <div className="home">
      <header className="hero group-hero" data-group={group} data-uir-scheme={group === "pdf" ? "dark" : "light"}>
        <div className="hero-in">
          <SectionHeader titleAs="h1" size="lg" description={words.lead}
            title={<><span className="hero-start">{words.title(toolsOf(group).length)}</span> <mark className="hero-mark">{T.group.mark}</mark></>} />
          <PrivacyBadge />
        </div>
      </header>
      <div className="page">
        <div className="tool-bar">
          <SearchField className="tool-search" size="lg" label={words.search} placeholder={words.example} shortcut="/" value={text} onValueChange={setText} />
          <span className="other-groups">
            {GROUPS.filter((other) => other !== group).map((other) => <Link key={other} as={RouterLink} href={groupPath(other)}>{T.group[other].door(toolsOf(other).length)}</Link>)}
          </span>
        </div>
        {!query ? <Topics group={group} />
          : found.length ? <Cards tools={found} />
          : <EmptyState announce title={T.home.noResults} description={T.home.noResultsHint} titleAs="h2" />}
      </div>
    </div>
  );
}

export const PdfPage = () => <GroupPage group="pdf" />;
export const ImagePage = () => <GroupPage group="image" />;
export const AudioPage = () => <GroupPage group="audio" />;
export const VideoPage = () => <GroupPage group="video" />;
export const CodePage = () => <GroupPage group="code" />;
