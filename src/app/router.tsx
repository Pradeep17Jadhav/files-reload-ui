import type { ComponentType } from "react";
import type { Guide } from "../tools/guide";
import { GROUPS, groupPath, TOOLS, toolPath, toolsOf, type ToolMeta } from "../tools/registry";
import { T } from "../text/en";
import { Home } from "./Home";
import { INFO_PAGES } from "./infoPages";
import type { ToolGuide } from "./ToolGuide";

/** What is shown below a tool. Its words and its parts are loaded with the page that needs them, and not before. */
interface LoadedGuide { guide: Guide; View: typeof ToolGuide }
const GUIDES = import.meta.glob<{ default: Guide }>("../tools/*/guide.ts");

interface PageInfo {
  path: string;
  title: string;
  description: string;
  /** The file of the page, so that the build knows which scripts it needs. */
  source: string;
  load(): Promise<ComponentType>;
  tool?: ToolMeta;
}
export interface LoadedPage extends Pick<PageInfo, "path" | "title" | "description"> {
  Page: ComponentType;
  tool: ToolMeta | null;
  below: LoadedGuide | null;
}

const normalize = (path: string) => (path.endsWith("/") ? path : `${path}/`);

export const PAGES: readonly PageInfo[] = [
  { path: "/", title: `${T.brand}: ${T.tagline}`, description: T.home.description, source: "src/app/Home.tsx", load: async () => Home },
  ...GROUPS.map((group): PageInfo => ({
    path: groupPath(group),
    title: `${T.group[group].title(toolsOf(group).length)} ${T.group.promise} | ${T.brand}`,
    description: T.group[group].description,
    source: "src/app/GroupPage.tsx",
    load: async () => {
      const { PdfPage, ImagePage, AudioPage, VideoPage, CodePage } = await import("./GroupPage");
      return { pdf: PdfPage, image: ImagePage, audio: AudioPage, video: VideoPage, code: CodePage }[group];
    },
  })),
  ...TOOLS.map((tool): PageInfo => ({
    path: toolPath(tool),
    tool,
    title: `${tool.name} | ${T.brand}`,
    description: `${tool.description} Free, and your files never leave your device.`,
    source: `src/tools/${tool.id}/index.tsx`,
    load: async () => {
      const { default: Tool } = await tool.load();
      return () => <Tool tool={tool} />;
    },
  })),
  ...INFO_PAGES.map(({ name, path, description, source, load }): PageInfo => ({ path, description, source, load, title: `${name.replace(` ${T.brand}`, "")} | ${T.brand}` })),
];
/** Stands in for every address without a page. */
export const NOT_FOUND: PageInfo = {
  path: "/404/", title: `${T.notFound.title} | ${T.brand}`, description: T.notFound.text,
  source: "src/app/NotFound.tsx", load: async () => (await import("./NotFound")).NotFound,
};

async function loadGuide({ id }: ToolMeta): Promise<LoadedGuide | null> {
  const words = GUIDES[guideOf(id)];
  if (!words) return null;
  const [{ default: guide }, { ToolGuide: View }] = await Promise.all([words(), import("./ToolGuide")]);
  return { guide, View };
}
const guideOf = (id: string) => `../tools/${id}/guide.ts`;

export async function loadPage(path: string): Promise<LoadedPage> {
  const page = PAGES.find((candidate) => candidate.path === normalize(path));
  const { title, description, load, tool = null } = page ?? NOT_FOUND;
  // A tool is of use without its guide, so it opens even when that could not be loaded.
  const [Page, below] = await Promise.all([load(), tool && loadGuide(tool).catch(() => null)]);
  return { path: page?.path ?? path, title: below ? `${below.guide.title} | ${T.brand}` : title, description: below?.guide.description ?? description, Page, tool, below };
}
