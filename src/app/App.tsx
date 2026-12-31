import { lazy, Suspense, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "uireload/components/button";
import { ErrorBoundary } from "uireload/components/error-boundary";
import { Link } from "uireload/components/link";
import { Navbar } from "uireload/components/navbar";
import { PageFooter } from "uireload/components/page-footer";
import { Stack } from "uireload/components/stack";
import { ThemeSwitch } from "uireload/components/theme-switch";
import { T } from "../text/en";
import { TOOLS, toolPath } from "../tools/registry";
import { Logo } from "./Logo";
import { loadPage, RouterLink, setNavigator, type LoadedPage } from "./router";
import { hasUnsaved, setUnsaved } from "./session";
import { MessagePage } from "./TextPage";

const LeaveDialog = lazy(() => import("./LeaveDialog"));

const menu = (group: "pdf" | "image") =>
  TOOLS.filter((tool) => tool.group === group).map((tool) => ({ id: tool.id, label: tool.name, href: toolPath(tool), icon: tool.icon }));

const NAV = [
  { id: "pdf", label: T.nav.pdf, items: menu("pdf"), columns: 2 as const },
  { id: "image", label: T.nav.image, items: menu("image"), columns: 2 as const },
];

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
      page = await loadPage(to);
    } catch {
      if (id === latest.current) setFailed(to);
      return;
    }
    if (id !== latest.current) return;
    setUnsaved(false);
    if (push) window.history.pushState(null, "", to);
    path.current = to;
    document.title = page.title;
    startTransition(() => {
      setFailed(null);
      setCurrent(page);
    });
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  };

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
  const tool = TOOLS.find((candidate) => toolPath(candidate) === current.path);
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
        {...(tool ? { current: tool.id } : {})}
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
