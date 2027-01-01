import { useState } from "react";
import { Button } from "uireload/components/button";
import { Link } from "uireload/components/link";
import { Text } from "uireload/components/text";
import { forgetSettings } from "../components/hooks";
import { T } from "../text/en";
import { TOOL } from "../text/tools";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

export function Cookies() {
  const [done, setDone] = useState(false);
  return (
    <TextPage title={T.footer.cookies} changed>
      <p>The code of this site sets no cookies, and nothing on it follows you to other websites. That is why there is no cookie banner.</p>
      <Heading>What your browser remembers</Heading>
      <p>Some choices are kept in the local storage of your browser, so that you do not have to make them again. They stay on your device until you remove them, and are never sent to us:</p>
      <ul>
        <li>the options you chose last in a tool, such as a format, a size or a color</li>
        <li>the presets that you save yourself, with the names you give them</li>
        <li>whether you like the site light or dark</li>
        <li>the details of your business in the invoice generator, but only if you turn on “{TOOL.invoice.keep}”: its name, address, GSTIN, state, contact, and how to pay you</li>
      </ul>
      <p>Everyone who uses the same browser can see these business details, so leave that off on a shared device. Turning it off deletes them. Your customers, the items and your logo are never kept.</p>
      <p>The screen recorder keeps two switches, for the microphone and the sound of the computer, and never a recording. Trim video and Mute video keep nothing. The JSON formatter, regex tester and password generator keep only their options, never your text, your pattern or a password. The Base64, JWT and hash tools keep nothing. Files, file names and passwords are never kept by any tool.</p>
      <Heading>Parts of the site</Heading>
      <p>Like for any website, your browser keeps copies of pages and tools for a while, so that they open faster the next time.</p>
      <Heading>How to remove it</Heading>
      <p>This button removes the options, the presets and the business details. Every tool then starts with its usual options again.</p>
      <div><Button onClick={() => { forgetSettings(); setDone(true); }}>{T.footer.forget}</Button></div>
      <Text role="status" size="sm" tone="muted">{done && T.footer.forgotten}</Text>
      <p>It does not change the light or dark look, which has its own menu at the top. To remove that too, clear the data of this site in the settings of your browser.</p>
      <Heading>The service that hosts the site</Heading>
      <p>A hosting service may set a cookie of its own to protect its network from attacks. We do not use it for anything. More about hosting is on <Link as={RouterLink} href="/privacy/#who">the privacy page</Link>.</p>
    </TextPage>
  );
}
