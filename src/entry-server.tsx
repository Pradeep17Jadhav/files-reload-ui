import { renderToString } from "react-dom/server";
import { App } from "./app/App";
import { loadPage, NOT_FOUND, PAGES as KNOWN } from "./app/router";

/** Everything that becomes an HTML file. */
export const PAGES = [...KNOWN, NOT_FOUND];

export const render = async (path: string): Promise<string> => renderToString(<App first={await loadPage(path)} />);
