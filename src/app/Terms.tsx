import { T } from "../text/en";
import { Heading, TextPage } from "./TextPage";

export function Terms() {
  return (
    <TextPage title={T.footer.terms}>
      <Heading>Using the site</Heading>
      <p>FilesReload is free to use, for yourself and for your work. Your files and everything you make with them stay yours. They are never uploaded to us or stored by us: all work happens in your browser.</p>
      <Heading>What is not allowed</Heading>
      <p>The site, its code and its design are protected by copyright, and all rights are reserved. You may not copy, resell or rehost them, in whole or in part. The open source software inside it keeps its own licenses, which are listed on their own page.</p>
      <p>Only work on files that you have the right to change. Unlock PDF only opens files with the password you type.</p>
      <Heading>No guarantee</Heading>
      <p>The site is offered as it is. Keep your originals and check each result before you rely on it. As far as the law allows, we are not responsible for lost data, lost passwords or other damage from using the site.</p>
      <Heading>Changes</Heading>
      <p>These terms and the tools may change. The version on this page is the one that counts.</p>
    </TextPage>
  );
}
