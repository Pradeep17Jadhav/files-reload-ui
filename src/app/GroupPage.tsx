import { useDeferredValue, useState } from "react";
import { EmptyState } from "uireload/components/empty-state";
import { Link } from "uireload/components/link";
import { SearchField } from "uireload/components/search-field";
import { SectionHeader } from "uireload/components/section-header";
import { PrivacyBadge } from "../components/PrivacyBadge";
import type { FileGroup } from "../lib/fileType";
import { T } from "../text/en";
import { groupPath, searchTools, toolsOf } from "../tools/registry";
import { RouterLink } from "./RouterLink";
import { Cards, Topics } from "./ToolCards";

/** All tools for one kind of file. */
function GroupPage({ group }: { group: FileGroup }) {
  const [text, setText] = useState("");
  const query = useDeferredValue(text).trim();
  const words = T.group[group];
  const other = group === "pdf" ? "image" : "pdf";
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
          <SearchField className="tool-search" size="lg" label={words.search} placeholder={T.home.searchPlaceholder} shortcut="/" value={text} onValueChange={setText} />
          <Link as={RouterLink} href={groupPath(other)} className="other-group">{T.group[other].door(toolsOf(other).length)}</Link>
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
