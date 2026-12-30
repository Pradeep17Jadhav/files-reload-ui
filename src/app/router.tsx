import type { AnchorHTMLAttributes, ComponentType, MouseEvent } from "react";
import { TOOLS, toolPath } from "../tools/registry";
import { T } from "../text/en";
import { Home } from "./Home";

export interface PageInfo {
  path: string;
  title: string;
  description: string;
}
export interface LoadedPage extends PageInfo {
  Page: ComponentType;
}

const normalize = (path: string) => (path.endsWith("/") ? path : `${path}/`);

export const PAGES: readonly PageInfo[] = [
  { path: "/", title: `${T.brand}: ${T.tagline}`, description: T.home.description },
  ...TOOLS.map((tool) => ({
    path: toolPath(tool),
    title: `${tool.name} in your browser, without uploading | ${T.brand}`,
    description: `${tool.description} Free, and your files never leave your device.`,
  })),
  { path: "/privacy/", title: `Privacy | ${T.brand}`, description: "Your files are never uploaded. Here is how that works and how to check it yourself." },
  { path: "/terms/", title: `Terms of use | ${T.brand}`, description: "The simple terms for using FilesReload." },
  { path: "/licenses/", title: `Third-party licenses | ${T.brand}`, description: "The open source software that FilesReload is built with." },
];

export async function loadPage(path: string): Promise<LoadedPage> {
  const info = PAGES.find((page) => page.path === normalize(path));
  if (!info) {
    const { NotFound } = await import("./NotFound");
    return { path, title: `${T.notFound.title} | ${T.brand}`, description: T.home.description, Page: NotFound };
  }
  const tool = TOOLS.find((candidate) => toolPath(candidate) === info.path);
  if (tool) {
    const { default: Tool } = await tool.load();
    return { ...info, Page: () => <Tool tool={tool} /> };
  }
  switch (info.path) {
    case "/privacy/": return { ...info, Page: (await import("./Privacy")).Privacy };
    case "/terms/": return { ...info, Page: (await import("./Terms")).Terms };
    case "/licenses/": return { ...info, Page: (await import("./Licenses")).Licenses };
    default: return { ...info, Page: Home };
  }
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
