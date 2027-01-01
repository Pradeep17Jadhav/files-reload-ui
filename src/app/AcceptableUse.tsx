import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

export function AcceptableUse() {
  return (
    <TextPage title={T.footer.acceptableUse} changed>
      <p>The tools are for files that you may work with. We cannot see what you do with them, so you are the one who has to keep to the law and to these rules. They are part of <Link as={RouterLink} href="/terms/">the terms of use</Link>.</p>
      <Heading>Do not use the tools to</Heading>
      <ul>
        <li>forge or falsify documents, such as contracts, certificates, invoices, identity papers or evidence</li>
        <li>sign for another person without their permission</li>
        <li>remove a password or other protection from a file that you have no right to open</li>
        <li>copy, change or share the work of others where the law or its owner does not allow it, or remove marks that say who made it</li>
        <li>deceive, threaten, harass or shame someone, or pretend to be them</li>
        <li>record someone without the permission that the law of your place asks for. A recording of your screen can also catch other people, calls, messages and protected films.</li>
        <li>make or change anything that sexually exploits children, or any other content that is illegal</li>
      </ul>
      <Heading>Leave the site intact</Heading>
      <ul>
        <li>Do not attack or overload it, or try to get around its security.</li>
        <li>Do not offer a copy of it as your own. What the open source licenses allow is not affected.</li>
      </ul>
    </TextPage>
  );
}
