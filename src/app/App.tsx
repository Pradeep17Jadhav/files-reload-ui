import { lazy, Suspense, useEffect, useRef, useState, useTransition, type SyntheticEvent } from "react";
import { Button } from "uireload/components/button";
import { ErrorBoundary } from "uireload/components/error-boundary";
import { Navbar } from "uireload/components/navbar";
import { ThemeSwitch } from "uireload/components/theme-switch";
import { T } from "../text/en";
import { GROUPS, groupPath, toolPath, toolsOf, TOPICS } from "../tools/registry";
import { FullFooter, ToolFooter } from "./Footer";
import { Logo } from "./Logo";
import { GROUP_ICONS } from "./groupIcons";
import { loadPage, type LoadedPage } from "./router";
import { RouterLink, setNavigator } from "./RouterLink";
import { hasHandoff, hasUnsaved, setInUse, setUnsaved, useInUse } from "./session";
import { MessagePage } from "./TextPage";

const pageId = (group: string) => `all-${group}`;
const LeaveDialog = lazy(() => import("./LeaveDialog"));
const GuideDialog = lazy(() => import("./GuideDialog"));

/** Parts of a tool page where a click does not begin any work: choosing a file can still be cancelled. `Workspace` says itself when there are files. */
const NOT_YET = "a, .tool-head, .first-drop, .camera";
/** Work in a tool that starts without a file has begun. After a click and not before, since the page may get shorter, and the click would land elsewhere. */
const begin = ({ target }: SyntheticEvent) => {
  if (target instanceof Element && target.closest(".tool-page") && !target.closest(NOT_YET)) setInUse(true);
};

/** The page with all tools first, then the tools by topic. `data-column` and `data-head` are for the styles. */
const NAV = GROUPS.map((group) => ({
  id: group,
  label: <span data-menu={group}>{T.nav[group]}</span>,
  columns: 2 as const,
  items: [
    { id: pageId(group), label: <span data-all>{T.group[group].door(toolsOf(group).length)}</span>, href: groupPath(group), icon: GROUP_ICONS[group] },
    ...TOPICS[group].flatMap((topic, column) => [
      { id: topic, label: <span data-head data-column={column}>{T.topics[topic].short}</span>, href: `${groupPath(group)}#${topic}` },
      ...toolsOf(group).filter((tool) => tool.topic === topic).map((tool) => ({ id: tool.id, label: <span data-column={column}>{tool.name}</span>, href: toolPath(tool), icon: tool.icon })),
    ]),
  ],
}));

export function App({ first }: { first: LoadedPage }) {
  const [current, setCurrent] = useState(first);
  const [leaving, setLeaving] = useState<string | null>(null);
  /** The address of a page that could not be loaded. */
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const main = useRef<HTMLElement>(null);
  const path = useRef(first.path);
  const latest = useRef(0);

  const open = async (to: string, push: boolean) => {
    const id = ++latest.current;
    let page: LoadedPage;
    try {
      page = await loadPage(to.split("#")[0]!);
    } catch {
      // Most often the site has a new version, and the files of the one in this tab are gone. Loading the page for real gets the new one.
      // Not when that would lose the files for the next tool, or without a connection.
      const there = !hasHandoff() && (await fetch(to, { cache: "no-store" }).then(({ ok }) => ok, () => false));
      if (id !== latest.current) return;
      if (!there) return setFailed(to);
      setUnsaved(false);
      if (push) window.location.assign(to);
      else window.location.reload();
      return;
    }
    if (id !== latest.current) return;
    setUnsaved(false);
    if (push) window.history.pushState(null, "", to);
    path.current = to.split("#")[0]!;
    document.title = page.title;
    startTransition(() => {
      setFailed(null);
      setCurrent(page);
    });
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  };

  // A link to a section of another page. The browser does this by itself only for a page that it loads.
  useEffect(() => {
    const { hash } = window.location;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [current]);

  useEffect(() => {
    setNavigator((to) => {
      if (hasUnsaved()) setLeaving(to);
      else void open(to, true);
    });
    const back = () => {
      const to = window.location.pathname;
      if (to === path.current) return;
      if (hasUnsaved()) {
        // The address has changed already. Put it back until the person has decided.
        window.history.pushState(null, "", path.current);
        setLeaving(to);
      } else void open(to, false);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  useEffect(() => {
    // The page can be seen before its code is there. Files that were chosen in between would be forgotten.
    for (const input of document.querySelectorAll<HTMLInputElement>('input[type="file"]')) {
      if (input.files?.length) input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, []);

  const { Page, tool, below } = current;
  const inUse = useInUse();
  const [asking, setAsking] = useState(false);
  const guideRef = useRef<HTMLDivElement>(null);
  const showsGuide = below !== null && !inUse && failed === null;
  useEffect(() => () => {
    setInUse(false);
    setAsking(false);
  }, [current.path]);
  const here = tool?.id ?? GROUPS.filter((group) => groupPath(group) === current.path).map(pageId)[0];
  return (
    <div className="app" data-guide={showsGuide || undefined}>
      <a className="skip" href="#main">{T.skip}</a>
      <Navbar
        className="app-bar"
        position="sticky"
        collapseBelow="sm"
        linkComponent={RouterLink}
        brand={<RouterLink href="/" className="brand" aria-label={T.nav.home}><Logo />{T.brand}</RouterLink>}
        items={NAV}
        {...(here ? { current: here } : {})}
        actions={<ThemeSwitch appearance="menu" />}
      />
      <main id="main" ref={main} tabIndex={-1} aria-busy={pending} onClick={begin} onInput={begin} onDrop={begin}>
        {failed !== null ? (
          // A real page load of what the person asked for, since the site may have a new version.
          <MessagePage urgent title={T.loadFailed.title} text={T.loadFailed.text}
            action={<Button variant="solid" tone="primary" onClick={() => { setUnsaved(false); window.location.assign(failed); }}>{T.loadFailed.action}</Button>} />
        ) : (
          <ErrorBoundary resetKeys={[current.path]} display="page">
            <Page key={current.path} />
          </ErrorBoundary>
        )}
        {showsGuide && tool && <div ref={guideRef}><below.View tool={tool} guide={below.guide} /></div>}
      </main>
      {tool ? <ToolFooter onGuide={below && (() => (showsGuide ? guideRef.current?.scrollIntoView() : setAsking(true)))} /> : <FullFooter />}
      {asking && tool && below && <Suspense><GuideDialog name={tool.name} guide={below.guide} onClose={() => setAsking(false)} /></Suspense>}
      {leaving !== null && (
        <Suspense>
          <LeaveDialog
            onStay={() => setLeaving(null)}
            onLeave={() => {
              setUnsaved(false);
              setLeaving(null);
              void open(leaving, true);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
