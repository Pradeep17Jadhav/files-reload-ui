import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { MailLink } from "./MailLink";
import { OWNER } from "./owner";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

export function LegalNotice() {
  return (
    <TextPage title={T.footer.legalNotice} changed>
      <Heading>Who runs this site</Heading>
      <p>{T.brand} is run by {OWNER.name}, {OWNER.address}. Where this site says “we” or “us”, that is who is meant.</p>
      <Heading>How to reach us</Heading>
      <p>By email: <MailLink /></p>
      <Heading>What applies</Heading>
      <p><Link as={RouterLink} href="/terms/">The terms of use</Link> say what applies when you use the site, and <Link as={RouterLink} href="/privacy/">the privacy page</Link> says who can see what.</p>
    </TextPage>
  );
}
