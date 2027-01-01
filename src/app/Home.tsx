import { useDeferredValue, useState } from "react";
import { ActionCard } from "uireload/components/action-card";
import { Button } from "uireload/components/button";
import { Callout } from "uireload/components/callout";
import { EmptyState } from "uireload/components/empty-state";
import { FileUpload } from "uireload/components/file-upload";
import { Grid } from "uireload/components/grid";
import { SearchField } from "uireload/components/search-field";
import { SectionHeader } from "uireload/components/section-header";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import ImageOutlined from "uireload/icons/ImageOutlined";
import { ChoiceButtons } from "../components/fields";
import { usePastedFiles } from "../components/hooks";
import { ACCEPT, groupOf, type FileGroup } from "../lib/fileType";
import { makeWorkFiles, type WorkFile } from "../lib/workFiles";
import { T } from "../text/en";
import { GROUPS, groupPath, searchTools, TOOLS, toolsFor, toolsOf } from "../tools/registry";
import { PrivacyPromise } from "./PrivacyPromise";
import { RouterLink } from "./RouterLink";
import { handOver } from "./session";
import { Cards, Topics } from "./ToolCards";

const SHOW = [
  { value: "all", label: T.home.all(TOOLS.length) },
  ...GROUPS.map((group) => ({ value: group, label: `${T.nav[group]} ${toolsOf(group).length}` })),
] as const;

export function Home() {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<WorkFile[]>([]);
  const [show, setShow] = useState<FileGroup | "all">("all");
  const query = useDeferredValue(text);

  const add = async (added: File[]) => {
    const made = await makeWorkFiles(added);
    setFiles((now) => [...now, ...made]);
  };
  usePastedFiles((pasted) => void add(pasted));

  const usable = files.filter((file) => !file.error);
  const groups = usable.map((file) => groupOf(file.kind));
  const suggestions = toolsFor(groups);
  const type = !groups.includes("image") ? "pdf" : !groups.includes("pdf") ? "image" : "both";
  const found = searchTools(query);
  const chosen = files.length > 0;

  return (
    <div className="home" data-chosen={chosen || undefined}>
      {/* The first thing people see has the color of the site, in light and dark mode alike. */}
      <header className="hero" data-uir-scheme="dark">
        <div className="hero-in">
          <SectionHeader titleAs="h1" size={chosen ? "sm" : "lg"} title={<><span className="hero-start">{T.home.title}</span> <mark className="hero-mark">{T.home.titleMark}</mark></>}
            {...(chosen ? {} : { description: T.home.lead })} />
          <div className="hero-paper" data-uir-scheme="light">
            <FileUpload
              className="hero-drop"
              size={chosen ? "sm" : "lg"}
              multiple
              value={files.map(({ id, name, size, file, error }) => ({
                id, name, size, type: file.type, file: file as File, ...(error ? { status: "error" as const, error: T.errors[error] } : {}),
              }))}
              accept={`${ACCEPT.pdf},${ACCEPT.image}`}
              prompt={chosen ? T.home.addMore : <>{T.home.drop} <span className="hero-choose">{T.home.choose}</span></>}
              {...(chosen ? {} : { icon: false as const, hint: <>{T.home.dropHint} <span className="kinds">{T.home.kinds.map((kind) => <span key={kind}>{kind} </span>)}</span></> })}
              onFilesAdd={(added) => void add(added)}
              onRemove={({ id }) => setFiles((now) => now.filter((file) => file.id !== id))}
            />
            <span className="hero-fold" />
          </div>
        </div>
      </header>
      <div className="page">
        {!chosen && <PrivacyPromise check />}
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
            <Grid as="ul" container minItemWidth="min(100%, 30rem)" spacing={1.5} className="doors">
              {GROUPS.map((group) => (
                <Grid as="li" key={group}>
                  <ActionCard className="door" data-group={group} classNames={{ icon: "tool-icon" }} titleAs="h2" title={T.group[group].door(toolsOf(group).length)} description={T.group[group].text}
                    icon={group === "pdf" ? <FileTextOutlined /> : <ImageOutlined />} href={groupPath(group)} linkComponent={RouterLink} arrow={false} tone={group === "pdf" ? "primary" : "secondary"} />
                </Grid>
              ))}
            </Grid>
            <div className="tool-bar">
              <SearchField
                className="tool-search"
                size="lg"
                label={T.home.search}
                placeholder={T.home.searchPlaceholder}
                shortcut="/"
                value={text}
                onValueChange={setText}
              />
              {!query.trim() && <ChoiceButtons label={T.home.show} value={show} options={SHOW} onChange={setShow} />}
            </div>
            {query.trim() ? (
              found.length ? <Cards tools={found} /> : <EmptyState announce title={T.home.noResults} description={T.home.noResultsHint} titleAs="h2" />
            ) : (
              GROUPS.filter((group) => show === "all" || show === group).map((group) => <Topics key={group} group={group} />)
            )}
          </>
        )}
      </div>
    </div>
  );
}
