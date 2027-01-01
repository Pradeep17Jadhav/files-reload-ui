import type { ComponentType } from "react";
import { T } from "../text/en";

export interface InfoPage {
  path: string;
  /** Its heading, its link in the footer, and its title in the browser. */
  name: string;
  description: string;
  /** The file of the page, so that the build knows which scripts it needs. */
  source: string;
  load(): Promise<ComponentType>;
  /** Under "Legal" in the footer, and not under "About". */
  legal?: boolean;
  /** Also in the small footer of the tools. */
  always?: boolean;
}

const t = T.footer;

/** Every page to read, in the order of the footer. A new one only needs an entry here. Its name and description are what search engines show, see `docs/seo.md`. */
export const INFO_PAGES: readonly InfoPage[] = [
  {
    path: "/about/", name: t.about, description: "What FilesReload is, how it works, and why it never needs your files.",
    source: "src/app/About.tsx", load: async () => (await import("./About")).About,
  },
  {
    path: "/faq/", name: t.faq, description: "Are files uploaded, how large can they be, and where are the results? Short answers about FilesReload.",
    source: "src/app/Faq.tsx", load: async () => (await import("./Faq")).Faq,
  },
  {
    path: "/accessibility/", name: t.accessibility, description: "How FilesReload works with a keyboard, a screen reader and large text, and what is still missing.",
    source: "src/app/Accessibility.tsx", load: async () => (await import("./Accessibility")).Accessibility,
  },
  {
    path: "/privacy/", name: t.privacy, description: "Your files are never uploaded. Here is who can see what, and how to check it yourself.",
    source: "src/app/Privacy.tsx", load: async () => (await import("./Privacy")).Privacy, always: true,
  },
  {
    path: "/contact/", name: t.contact, description: "How to reach FilesReload with a question, a problem or a request.",
    source: "src/app/Contact.tsx", load: async () => (await import("./Contact")).Contact,
  },
  {
    legal: true, path: "/terms/", name: t.terms, description: "The simple terms for using FilesReload.",
    source: "src/app/Terms.tsx", load: async () => (await import("./Terms")).Terms, always: true,
  },
  {
    legal: true, path: "/disclaimer/", name: t.disclaimer, description: "What the tools can and cannot promise, and what to check before you rely on a result.",
    source: "src/app/Disclaimer.tsx", load: async () => (await import("./Disclaimer")).Disclaimer,
  },
  {
    legal: true, path: "/acceptable-use/", name: t.acceptableUse, description: "What the tools of FilesReload may not be used for.",
    source: "src/app/AcceptableUse.tsx", load: async () => (await import("./AcceptableUse")).AcceptableUse,
  },
  {
    legal: true, path: "/cookies/", name: t.cookies, description: "FilesReload sets no cookies. Here is what your browser remembers, and how to remove it.",
    source: "src/app/Cookies.tsx", load: async () => (await import("./Cookies")).Cookies,
  },
  {
    legal: true, path: "/copyright/", name: t.copyright, description: "Who owns your files, the site and the names on it, and how copyright applies.",
    source: "src/app/Copyright.tsx", load: async () => (await import("./Copyright")).Copyright,
  },
  {
    legal: true, path: "/licenses/", name: t.licenses, description: "The open source software that FilesReload is built with.",
    source: "src/app/Licenses.tsx", load: async () => (await import("./Licenses")).Licenses, always: true,
  },
  {
    legal: true, path: "/legal/", name: t.legalNotice, description: "Who runs FilesReload, and how to reach them.",
    source: "src/app/LegalNotice.tsx", load: async () => (await import("./LegalNotice")).LegalNotice,
  },
];
