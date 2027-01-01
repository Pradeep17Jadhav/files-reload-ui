import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { MailLink } from "./MailLink";
import { OWNER } from "./owner";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

export function Terms() {
  return (
    <TextPage title={T.footer.terms} changed>
      <p>These terms apply when you use FilesReload, which is run by {OWNER.name}, {OWNER.address} (“we” or “us”). If you do not agree with them, please do not use the site.</p>
      <Heading>Using the site</Heading>
      <p>FilesReload is free to use, for yourself and for your work. Your files and everything you make with them stay yours. They are never uploaded to us or stored by us: all work happens in your browser.</p>
      <p>If you are too young to agree to terms like these where you live, ask a parent or guardian first.</p>
      <Heading>Your part</Heading>
      <p>Only work on files that you have the right to change, and keep to the law. You are responsible for what you do with the tools and with their results. <Link as={RouterLink} href="/acceptable-use/">The rules for using the tools</Link> are part of these terms.</p>
      <Heading>The site belongs to us</Heading>
      <p>The site, its code and its design are protected by copyright, and all rights are reserved. You may not copy, resell or rehost them, in whole or in part. The open source software inside it keeps <Link as={RouterLink} href="/licenses/">its own licenses</Link>. Nothing in these terms takes away a right that those licenses give you, such as changing that software, or taking it apart to fix your changes.</p>
      <Heading id="no-guarantee">No guarantee</Heading>
      <p>The site is offered as it is and as it is available, for free. We do not promise that it is free of mistakes, that it suits a certain purpose, or that it is always there. Keep your originals and check each result before you rely on it. <Link as={RouterLink} href="/disclaimer/">What to check, tool by tool</Link></p>
      <Heading>Our responsibility</Heading>
      <p>As far as the law allows, we are not responsible for lost data, lost passwords, lost income or other damage from using the site, or from not being able to use it.</p>
      <p>Some responsibility cannot be excluded by law, such as for harm done on purpose. These terms do not exclude it, and they do not take away the rights that you have as a consumer.</p>
      <Heading>Law and courts</Heading>
      <p>The law of {OWNER.law} applies to these terms. As far as the law allows, disputes are decided by the courts in {OWNER.courts}. If you are a consumer, you keep the protection and the courts that the law of the place where you live gives you.</p>
      <Heading>Changes</Heading>
      <p>The tools and these terms may change, and the site may end. The version on this page is the one that counts, from the day it is published. If one part of these terms is not valid, the others still are.</p>
      <p>Questions about these terms go to <MailLink />.</p>
    </TextPage>
  );
}
