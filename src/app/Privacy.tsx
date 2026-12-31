import { Callout } from "uireload/components/callout";
import { T } from "../text/en";
import { PrivacyPromise } from "./PrivacyPromise";
import { Heading, TextPage } from "./TextPage";

export function Privacy() {
  return (
    <TextPage title={T.footer.privacy}>
      <PrivacyPromise columns={2} />
      <p>This works because the tools themselves are downloaded to your browser. They run there like a program on your computer, so your files have no reason to go anywhere.</p>
      <Heading>What happens to your files</Heading>
      <ul>
        <li>They are never sent anywhere. There is no upload, no account and no server of ours that could receive them.</li>
        <li>They live in the memory of the open tab, and are gone when you close it.</li>
        <li>File names, contents and passwords are not stored or logged.</li>
      </ul>
      <Heading>What is stored</Heading>
      <p>Your browser remembers the options you chose last, such as a quality or a page size, and whether you like light or dark. That stays on your device. You can remove it by clearing the data of this site in your browser.</p>
      <Heading>No one else is watching</Heading>
      <p>There are no ads, no statistics and no code from other companies. Like any website, the service that hosts these pages sees that a browser asked for them, but nothing about your files.</p>
      <Heading>Check it yourself</Heading>
      <ol>
        <li>Open any tool, then open the developer tools of your browser with F12, or Command, Option and I on a Mac.</li>
        <li>Go to the Network tab and choose a file on the page.</li>
        <li>Use the tool and watch the list. You will only see parts of this site being downloaded with “GET”. Nothing is sent.</li>
      </ol>
      <Callout>There is also a lock on the door. This site tells your browser to block any connection to another address, with a rule called a Content Security Policy. You can read it in the Network tab, in the response headers of this page: it says connect-src 'self'.</Callout>
    </TextPage>
  );
}
