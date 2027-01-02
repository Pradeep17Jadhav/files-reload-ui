import { SITE } from "../app/owner";

export type Project = {
  id: string;
  name: string;
  url: string;
  /** From the description that the site gives to search engines. */
  description: string;
  /** In the group "More from Pradeep" of the large footer. Two to four that suit people who come here for their files. */
  show: boolean;
};

/** The projects of the owner, in the order of the footer. Every name and link to them on this site comes from here. */
export const PROJECTS = [
  {
    id: "gloomp", name: "Gloomp", url: "https://gloomp.pradeepjadhav.com", show: true,
    description: "Free Chrome extension to draw, highlight, and add notes on any website.",
  },
  {
    id: "moneyreload", name: "MoneyReload", url: "https://moneyreload.pradeepjadhav.com", show: true,
    description: "Free calculators for SIP, loan EMI, mortgage, FD, RD, income tax and more.",
  },
  {
    id: "tradingreload", name: "TradingReload", url: "https://tradingreload.pradeepjadhav.com", show: false,
    description: "Trading journal and workspace for MetaTrader 5 (MT5): live charts, paper trading, bar replay, risk limits and trade analytics in your browser.",
  },
  {
    id: "tradingreload-chart", name: "TradingReload Chart", url: "https://tradingreload.pradeepjadhav.com/chart", show: false,
    description: "Canvas-based React candlestick chart for trading apps: live prices, draggable SL/TP, drawing tools, indicators and multi-chart sync.",
  },
  {
    id: "authreload", name: "AuthReload", url: "https://authreload.pradeepjadhav.com", show: false,
    description: "Add passkeys, two-factor codes (TOTP) and recovery codes to your Node.js app with one TypeScript library.",
  },
  // Not in the group, since the last line of the footer links to it.
  {
    id: "uireload", name: "UIReload", url: "https://uireload.pradeepjadhav.com", show: false,
    description: "React component library with 128 accessible components, charts and 786 icons.",
  },
  // This site.
  {
    id: "filesreload", name: "FilesReload", url: SITE, show: false,
    description: "Free PDF, image, audio, video and developer tools: merge, compress, convert, trim and more.",
  },
] as const satisfies readonly Project[];

/** The library that this site is made with. */
export const BUILT_WITH = PROJECTS.find(({ id }) => id === "uireload")!;
