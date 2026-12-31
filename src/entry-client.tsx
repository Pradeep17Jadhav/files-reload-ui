import "@fontsource-variable/gabarito";
import "uireload/styles.css";
import "uireload/baseline.css";
import "uireload/tones.css";
import "./styles.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./app/App";
import { loadPage } from "./app/router";

const root = document.getElementById("root")!;
const page = await loadPage(window.location.pathname);
if (root.firstElementChild) hydrateRoot(root, <App first={page} />);
else {
  document.title = page.title;
  createRoot(root).render(<App first={page} />);
}
