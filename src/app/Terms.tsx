import { Text } from "uireload/components/text";
import { T } from "../text/en";

export function Terms() {
  return (
    <article className="page prose">
      <Text variant="h1" size="2xl">{T.footer.terms}</Text>
      <Text variant="h2" size="lg">Using the site</Text>
      <p>FilesReload is free to use, for yourself and for your work. Your files and everything you make with them stay yours.</p>
      <Text variant="h2" size="lg">What is not allowed</Text>
      <p>The site, its code and its design are protected by copyright, and all rights are reserved. You may not copy, resell or rehost them, in whole or in part. The open source software inside it keeps its own licenses, which are listed on their own page.</p>
      <p>Only work on files that you have the right to change. Unlock PDF only opens files with the password you type.</p>
      <Text variant="h2" size="lg">No guarantee</Text>
      <p>The site is offered as it is. Keep your originals and check each result before you rely on it. As far as the law allows, we are not responsible for lost data, lost passwords or other damage from using the site.</p>
      <Text variant="h2" size="lg">Changes</Text>
      <p>These terms and the tools may change. The version on this page is the one that counts.</p>
    </article>
  );
}
