import { useDeferredValue, useEffect, useState } from "react";
import { ActionCard } from "uireload/components/action-card";
import { Button } from "uireload/components/button";
import { Callout } from "uireload/components/callout";
import { EmptyState } from "uireload/components/empty-state";
import { FileUpload } from "uireload/components/file-upload";
import { Grid } from "uireload/components/grid";
import { SearchField } from "uireload/components/search-field";
import { SectionHeader } from "uireload/components/section-header";
import { makeWorkFiles, type WorkFile } from "../components/workspace/files";
import { ACCEPT_IMAGE, ACCEPT_PDF } from "../lib/fileType";
import { T } from "../text/en";
import { searchTools, toolPath, toolsFor, type ToolMeta } from "../tools/registry";
import { RouterLink } from "./router";
import { handOver } from "./session";

function Cards({ tools, onOpen }: { tools: readonly ToolMeta[]; onOpen?: () => void }) {
  return (
    <Grid as="ul" container minItemWidth="min(100%, 16rem)" spacing={1.5} className="tool-grid">
      {tools.map((tool) => (
        <Grid as="li" key={tool.id}>
          <ActionCard
            className="tool-card"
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

export function Home() {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<WorkFile[]>([]);
  const query = useDeferredValue(text);

  const add = async (added: File[]) => {
    const made = await makeWorkFiles(added);
    setFiles((now) => [...now, ...made]);
  };
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const pasted = [...(event.clipboardData?.files ?? [])];
      if (pasted.length && !event.defaultPrevented) void add(pasted);
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, []);

  const usable = files.filter((file) => !file.error);
  const kinds = usable.map((file) => (file.kind === "pdf" ? "pdf" as const : "image" as const));
  const suggestions = toolsFor(kinds);
  const type = !kinds.includes("image") ? "pdf" : !kinds.includes("pdf") ? "image" : "both";
  const found = searchTools(query);
  const chosen = files.length > 0;

  return (
    <div className="page home">
      <header className="hero" data-chosen={chosen || undefined}>
        <SectionHeader titleAs="h1" size={chosen ? "sm" : "lg"} title={T.home.title} description={T.home.lead} />
        <FileUpload
          className="hero-drop"
          size={chosen ? "sm" : "md"}
          multiple
          value={files.map(({ id, name, size, file, error }) => ({
            id, name, size, type: file.type, file: file as File, ...(error ? { status: "error" as const, error: T.errors[error] } : {}),
          }))}
          accept={`${ACCEPT_PDF},${ACCEPT_IMAGE}`}
          prompt={chosen ? T.home.addMore : T.home.drop}
          {...(chosen ? {} : { hint: T.home.dropHint })}
          onFilesAdd={(added) => void add(added)}
          onRemove={({ id }) => setFiles((now) => now.filter((file) => file.id !== id))}
        />
      </header>
      {chosen ? (
        <section aria-labelledby="supported" className="tool-section">
          {suggestions.length ? (
            <>
              <SectionHeader size="sm" layout="split" titleId="supported" title={T.home.supported[type]}
                actions={<Button onClick={() => setFiles([])}>{T.home.clear}</Button>} />
              <Callout size="sm" role="status" className="more-tools">
                {T.home.supportedHelp(usable.length, suggestions.length)} {T.home.more[type]}{usable.length > 1 && type !== "both" ? ` ${T.home.oneOnly}` : ""}
              </Callout>
              <Cards tools={suggestions} onOpen={() => handOver(usable)} />
            </>
          ) : (
            <EmptyState announce variant="outline" titleAs="h2" title={<span id="supported">{T.home.nothing}</span>}
              description={usable.length ? T.home.mixed : T.errors[files[0]!.error ?? "unsupported"]}
              actions={<Button onClick={() => setFiles([])}>{T.home.clear}</Button>} />
          )}
        </section>
      ) : (
        <>
          <SearchField
            className="tool-search"
            label={T.home.search}
            placeholder={T.home.searchPlaceholder}
            shortcut="/"
            value={text}
            onValueChange={setText}
          />
          {query.trim() ? (
            found.length ? <Cards tools={found} /> : <EmptyState announce title={T.home.noResults} description={T.home.noResultsHint} titleAs="h2" />
          ) : (
            (["pdf", "image"] as const).map((group) => (
              <section key={group} aria-labelledby={group} className="tool-section">
                <SectionHeader size="sm" titleId={group} title={T.groups[group]} />
                <Cards tools={found.filter((tool) => tool.group === group)} />
              </section>
            ))
          )}
        </>
      )}
    </div>
  );
}
