import { lazy, Suspense, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "uireload/components/button";
import { ErrorBoundary } from "uireload/components/error-boundary";
import { Link } from "uireload/components/link";
import { Navbar } from "uireload/components/navbar";
import { PageFooter } from "uireload/components/page-footer";
import { Stack } from "uireload/components/stack";
import { ThemeSwitch } from "uireload/components/theme-switch";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import ImageOutlined from "uireload/icons/ImageOutlined";
import { T } from "../text/en";
import { GROUPS, groupPath, TOOLS, toolPath, toolsOf, TOPICS } from "../tools/registry";
import { Logo } from "./Logo";
import { loadPage, type LoadedPage } from "./router";
import { RouterLink, setNavigator } from "./RouterLink";
import { hasHandoff, hasUnsaved, setUnsaved } from "./session";
import { MessagePage } from "./TextPage";

const pageId = (group: string) => `all-${group}`;
const LeaveDialog = lazy(() => import("./LeaveDialog"));

/** The page with all tools first, then the tools by topic. `data-column` and `data-head` are for the styles. */
const NAV = GROUPS.map((group) => ({
  id: group,
  label: <span data-menu={group}>{T.nav[group]}</span>,
  columns: 2 as const,
  items: [
    { id: pageId(group), label: <span data-all>{T.group[group].door(toolsOf(group).length)}</span>, href: groupPath(group), icon: group === "pdf" ? <FileTextOutlined /> : <ImageOutlined /> },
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

  const { Page } = current;
  const here = TOOLS.find((tool) => toolPath(tool) === current.path)?.id ?? GROUPS.filter((group) => groupPath(group) === current.path).map(pageId)[0];
  return (
    <div className="app">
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
      <main id="main" ref={main} tabIndex={-1} aria-busy={pending}>
        {failed !== null ? (
          // A real page load of what the person asked for, since the site may have a new version.
          <MessagePage urgent title={T.loadFailed.title} text={T.loadFailed.text}
            action={<Button variant="solid" tone="primary" onClick={() => { setUnsaved(false); window.location.assign(failed); }}>{T.loadFailed.action}</Button>} />
        ) : (
          <ErrorBoundary resetKeys={[current.path]} display="page">
            <Page key={current.path} />
          </ErrorBoundary>
        )}
      </main>
      <PageFooter
        className="app-footer"
        bottomStart={T.footer.rights}
        bottomEnd={
          <Stack as="nav" direction="row" wrap spacing={2} aria-label={T.footer.more}>
            <Link as={RouterLink} href="/privacy/" underline="hover">{T.footer.privacy}</Link>
            <Link as={RouterLink} href="/terms/" underline="hover">{T.footer.terms}</Link>
            <Link as={RouterLink} href="/licenses/" underline="hover">{T.footer.licenses}</Link>
          </Stack>
        }
      />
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
