import { renderToString } from "react-dom/server";
import { App } from "./app/App";
import { SITE } from "./app/owner";
import { loadPage, NOT_FOUND, PAGES as KNOWN } from "./app/router";
import { headOf } from "./app/seo";

/** Everything that becomes an HTML file. */
export const PAGES = [...KNOWN, NOT_FOUND];

export { SITE };

/** A page as HTML, with what belongs into its head. `site` is the address of the site, or empty. */
export async function render(path: string, site: string) {
  const page = await loadPage(path);
  return { body: renderToString(<App first={page} />), title: page.title, description: page.description, tags: headOf(page, site, path !== NOT_FOUND.path) };
}
