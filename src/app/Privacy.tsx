import { Callout } from "uireload/components/callout";
import { Text } from "uireload/components/text";
import { T } from "../text/en";

export function Privacy() {
  return (
    <article className="page prose">
      <Text variant="h1" size="2xl">{T.footer.privacy}</Text>
      <p>Most file websites send your file to their computer, work on it there and send it back. FilesReload does not. The tools themselves are downloaded to your browser, and your files are opened, changed and saved on your own device.</p>
      <Text variant="h2" size="lg">What happens to your files</Text>
      <ul>
        <li>They are never sent anywhere. There is no upload, no account and no server that could receive them.</li>
        <li>They live in the memory of the open tab, and are gone when you close it.</li>
        <li>File names, contents and passwords are not stored or logged.</li>
      </ul>
      <Text variant="h2" size="lg">What is stored</Text>
      <p>Your browser remembers the options you chose last, such as a quality or a page size, and whether you like light or dark. That stays on your device. You can remove it by clearing the data of this site in your browser.</p>
      <Text variant="h2" size="lg">No one else is watching</Text>
      <p>There are no ads, no statistics and no code from other companies. Like any website, the service that hosts these pages sees that a browser asked for them, but nothing about your files.</p>
      <Text variant="h2" size="lg">Check it yourself</Text>
      <ol>
        <li>Open any tool, then open the developer tools of your browser with F12, or Command, Option and I on a Mac.</li>
        <li>Go to the Network tab and choose a file on the page.</li>
        <li>Use the tool and watch the list. You will only see parts of this site being downloaded with “GET”. Nothing is sent.</li>
      </ol>
      <Callout>There is also a lock on the door. This site tells your browser to block any connection to another address, with a rule called a Content Security Policy. You can read it in the Network tab, in the response headers of this page: it says connect-src 'self'.</Callout>
    </article>
  );
}
