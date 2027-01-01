import { Text } from "uireload/components/text";
import { OWNER } from "./owner";

const WHO: readonly { who: string; sees: string; not?: string; advice?: string }[] = [
  {
    who: `We, who run the site (${OWNER.name})`,
    sees: "What the hosting company shows its customers, such as the number of visits or its logs. And what you write to us by email.",
    not: "Your files, their names, what is in them, your passwords, what you type, or the options you choose. The site sends us nothing, and has no statistics of its own.",
  },
  {
    who: "The company that hosts the site",
    sees: "Your internet address (IP address), the time, your browser and system, and the pages and parts of the site that you load. This shows which tool you opened. If you come from another website, your browser may also tell which one. The company may keep this in logs, under its own rules.",
    not: "Your files, or what you do with them in a tool.",
  },
  {
    who: "Your internet provider, or the network at work, at school or in a café",
    sees: "That your device connects to this site, and when.",
    not: "Normally neither the page nor your files, since the connection is encrypted (HTTPS). If your employer or school manages your device, it may see more.",
  },
  {
    who: "Your browser and its extensions",
    sees: "The browser can keep a history of pages and downloads. An extension that may read websites can see what is on the page, which can include your files.",
    advice: "For sensitive files, use a private window without extensions.",
  },
  {
    who: "Other people who use your device",
    sees: "The files you downloaded, the history of the browser, and the options and presets that are saved. Also the details of your business, if you let the invoice generator remember them.",
    not: "Normally, files that you did not download, once the tab is closed. Only the browser itself may still have temporary files of large ones for a while.",
  },
  {
    who: "Websites that we link to",
    sees: "What any website sees when you open it, such as your IP address.",
    not: "That you came from here. This site tells your browser not to pass that on.",
  },
  {
    who: "Email services",
    sees: "If you write to us: your address, your message and what you attach. It passes through your email service and ours.",
    not: "Anything that you do not put in the message.",
  },
];

/** A list and not a table, so that it can also be read on a phone. */
export const WhoSees = () => (
  <div className="who-sees">
    {WHO.map(({ who, sees, not, advice }) => (
      <section key={who}>
        <Text variant="h3" size="md">{who}</Text>
        <dl>
          <dt>Can see</dt><dd>{sees}</dd>
          {not && <><dt>Cannot see</dt><dd>{not}</dd></>}
          {advice && <><dt>What you can do</dt><dd>{advice}</dd></>}
        </dl>
      </section>
    ))}
  </div>
);
