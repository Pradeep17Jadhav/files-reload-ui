import type { AnchorHTMLAttributes, ComponentType, MouseEvent } from "react";
import { TOOLS, toolPath } from "../tools/registry";
import { T } from "../text/en";
import { Home } from "./Home";

interface PageInfo {
  path: string;
  title: string;
  description: string;
  /** The file of the page, so that the build knows which scripts it needs. */
  source: string;
  load(): Promise<ComponentType>;
}
export interface LoadedPage extends Pick<PageInfo, "path" | "title" | "description"> {
  Page: ComponentType;
}

const normalize = (path: string) => (path.endsWith("/") ? path : `${path}/`);

export const PAGES: readonly PageInfo[] = [
  { path: "/", title: `${T.brand}: ${T.tagline}`, description: T.home.description, source: "src/app/Home.tsx", load: async () => Home },
  ...TOOLS.map((tool): PageInfo => ({
    path: toolPath(tool),
    title: `${tool.name} in your browser, without uploading | ${T.brand}`,
    description: `${tool.description} Free, and your files never leave your device.`,
    source: `src/tools/${tool.id}/index.tsx`,
    load: async () => {
      const { default: Tool } = await tool.load();
      return () => <Tool tool={tool} />;
    },
  })),
  {
    path: "/privacy/", title: `Privacy | ${T.brand}`, description: "Your files are never uploaded. Here is how that works and how to check it yourself.",
    source: "src/app/Privacy.tsx", load: async () => (await import("./Privacy")).Privacy,
  },
  {
    path: "/terms/", title: `Terms of use | ${T.brand}`, description: "The simple terms for using FilesReload.",
    source: "src/app/Terms.tsx", load: async () => (await import("./Terms")).Terms,
  },
  {
    path: "/licenses/", title: `Third-party licenses | ${T.brand}`, description: "The open source software that FilesReload is built with.",
    source: "src/app/Licenses.tsx", load: async () => (await import("./Licenses")).Licenses,
  },
];
/** Stands in for every address without a page. */
export const NOT_FOUND: PageInfo = {
  path: "/404/", title: `${T.notFound.title} | ${T.brand}`, description: T.home.description,
  source: "src/app/NotFound.tsx", load: async () => (await import("./NotFound")).NotFound,
};

export async function loadPage(path: string): Promise<LoadedPage> {
  const page = PAGES.find((candidate) => candidate.path === normalize(path));
  const { title, description, load } = page ?? NOT_FOUND;
  return { path: page?.path ?? path, title, description, Page: await load() };
}

type Go = (path: string) => void;
let go: Go = (path) => window.location.assign(path);
export function setNavigator(next: Go): void {
  go = next;
}
export const navigate: Go = (path) => go(path);

/** A real link that changes the page without loading the site again. */
export function RouterLink({ href = "", onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const click = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (event.defaultPrevented || !plain || !href.startsWith("/") || rest.target || href.includes("#")) return;
    event.preventDefault();
    navigate(href);
  };
  return <a href={href} onClick={click} {...rest} />;
}
