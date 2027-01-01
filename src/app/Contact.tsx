import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { MailLink } from "./MailLink";
import { OWNER } from "./owner";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

const To = ({ href, children }: { href: string; children: string }) => <Link as={RouterLink} href={href}>{children}</Link>;

export function Contact() {
  return (
    <TextPage title={T.footer.contact}>
      <p>Write to <MailLink />. FilesReload is run by {OWNER.name}, {OWNER.address}.</p>
      <p><strong>Please do not attach private files.</strong> Unlike the tools, an email does leave your device.</p>

      <Heading>Maybe it is answered already</Heading>
      <ul>
        <li><To href="/faq/#problems">A tool does not work, or a file does not open</To></li>
        <li><To href="/faq/#bigger">A result is larger than the original</To></li>
        <li><To href="/faq/#locked">A PDF has a password</To></li>
        <li><To href="/privacy/#who">Who can see what I do here</To></li>
        <li><To href="/cookies/">How to remove saved options</To></li>
      </ul>

      <Heading>What to write</Heading>
      <dl className="keys">
        <div><dt>A problem with a tool</dt><dd>The name of the tool, your browser and device, what you did, and the exact words of the message you saw. The kind and size of the file help too. A picture of the screen is useful if nothing private is on it.</dd></div>
        <div><dt>A question or an idea</dt><dd>What you want to get done, and where you got stuck.</dd></div>
        <div><dt>Your privacy</dt><dd>What you want to know. To have a message deleted, write from the same address, so that we can find it.</dd></div>
        <div><dt>Copyright, or another right</dt><dd>The address of the page, and what belongs to you. <To href="/copyright/">What else we need</To></dd></div>
        <div><dt>Something that is hard to use</dt><dd>The tool, and what you use, such as a screen reader. <To href="/accessibility/">What works so far</To></dd></div>
      </dl>

      <Heading>What we cannot do</Heading>
      <ul>
        <li>Find, restore or delete a file that you worked on. We never had it.</li>
        <li>Open a file when its password is lost.</li>
        <li>Give legal or other professional advice.</li>
      </ul>
    </TextPage>
  );
}
