import { T } from "../text/en";
import { GROUPS, groupPath } from "../tools/registry";
import type { LoadedPage } from "./router";

/** One element of the head of a page: its name, its attributes, and the text in it. */
export type Tag = [name: "meta" | "link" | "script", attributes: Record<string, string>, text?: string];

/** The picture that other sites show beside a link, from `public/`. */
const SHARE = { file: "share.png", width: "1200", height: "630" };

type Step = readonly [name: string, path: string];
const schema = (type: string, rest: object) => ({ "@type": type, ...rest });

/** The path to a page, as search results show it. The same as in `ToolGuide`. */
function stepsTo({ path, tool }: LoadedPage): Step[] {
  const group = tool?.group ?? GROUPS.find((each) => groupPath(each) === path);
  if (!group) return [];
  return [[T.guide.home, "/"], [T.groups[group], groupPath(group)], ...(tool ? [[tool.name, path] as const] : [])];
}

/** What search engines and other sites read about a page. `site` is its address without a slash at the end, and empty while there is none. */
export function headOf(page: LoadedPage, site: string, found: boolean): Tag[] {
  const { path, title, description, tool } = page;
  if (!found) return [["meta", { name: "robots", content: "noindex" }]];
  const about: Tag[] = [
    ["meta", { property: "og:site_name", content: T.brand }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:title", content: title }],
    ["meta", { property: "og:description", content: description }],
    ["meta", { name: "twitter:card", content: site ? "summary_large_image" : "summary" }],
  ];
  // Everything below needs whole addresses.
  if (!site) return about;
  const at = (to: string) => site + to;
  const steps = stepsTo(page);
  const graph = [
    ...(path === "/" ? [
      schema("WebSite", { "@id": at("/#site"), name: T.brand, url: at("/"), description, inLanguage: "en", publisher: { "@id": at("/#owner") } }),
      schema("Organization", { "@id": at("/#owner"), name: T.brand, url: at("/"), logo: at("/icon.svg") }),
    ] : []),
    ...(tool ? [schema("WebApplication", {
      name: tool.name, url: at(path), description, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true, offers: schema("Offer", { price: "0", priceCurrency: "USD" }), isPartOf: { "@id": at("/#site") },
    })] : []),
    ...(steps.length ? [schema("BreadcrumbList", {
      itemListElement: steps.map(([name, to], i) => schema("ListItem", { position: i + 1, name, item: at(to) })),
    })] : []),
  ];
  return [
    ["link", { rel: "canonical", href: at(path) }],
    ...about,
    ["meta", { property: "og:url", content: at(path) }],
    ["meta", { property: "og:image", content: at(`/${SHARE.file}`) }],
    ["meta", { property: "og:image:width", content: SHARE.width }],
    ["meta", { property: "og:image:height", content: SHARE.height }],
    ["meta", { property: "og:image:alt", content: T.home.shareAlt }],
    // Only data: a browser never runs it, so the security policy has nothing to allow. "<" could end the element too early.
    ...(graph.length ? [["script", { type: "application/ld+json" }, JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c")] satisfies Tag] : []),
  ];
}
