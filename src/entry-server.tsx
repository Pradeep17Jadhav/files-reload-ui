import { renderToString } from "react-dom/server";
import { App } from "./app/App";
import { loadPage, PAGES } from "./app/router";

export { PAGES };

export async function render(path: string): Promise<{ html: string; title: string; description: string }> {
  const page = await loadPage(path);
  return { html: renderToString(<App first={page} />), title: page.title, description: page.description };
}
