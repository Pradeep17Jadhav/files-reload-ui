import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { MailLink } from "./MailLink";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

export function Copyright() {
  return (
    <TextPage title={T.footer.copyright} changed>
      <Heading>Your files</Heading>
      <p>Your files, and what you make from them here, stay as much yours as they were before. We get no rights to them, and we never receive a copy.</p>
      <Heading>The work of others</Heading>
      <p>Songs, photos, books and documents often belong to someone else. Changing the format, cutting a part out or making a file smaller does not change that. Only work on files that are yours, that you have permission for, or where the law allows it.</p>
      <Heading>This site</Heading>
      <p>The name, the design, the texts and the code of FilesReload are protected, and all rights are reserved. The open source software in it belongs to the people who made it, under <Link as={RouterLink} href="/licenses/">its own licenses</Link>.</p>
      <Heading>If you think your rights were hurt</Heading>
      <p>We do not store, show or pass on the files of visitors, so there is no file here that we could take down. If someone shares a file that is yours on another website, the people who run that website can help.</p>
      <p>If something that belongs to this site itself uses your work without permission, write to <MailLink /> and tell us:</p>
      <ul>
        <li>what the work is, and that it is yours or that you speak for its owner</li>
        <li>the address of the page where it is used</li>
        <li>your name, and how we can reach you</li>
      </ul>
      <p>If you are right, we remove it.</p>
    </TextPage>
  );
}
