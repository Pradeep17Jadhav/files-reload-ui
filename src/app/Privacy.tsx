import { Callout } from "uireload/components/callout";
import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { MailLink } from "./MailLink";
import { OWNER } from "./owner";
import { PrivacyPromise } from "./PrivacyPromise";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";
import { WhoSees } from "./WhoSees";

export function Privacy() {
  return (
    <TextPage title={T.footer.privacy} changed>
      <PrivacyPromise />
      <p>FilesReload is run by {OWNER.name}, {OWNER.address} (“we” or “us”).</p>
      <p>This works because the tools themselves are downloaded to your browser. They run there like a program on your computer, so your files have no reason to go anywhere.</p>
      <Heading>What happens to your files</Heading>
      <ul>
        <li>They are never sent anywhere. There is no upload, no account and no server of ours that could receive them.</li>
        <li>Files and results belong to the open tab. When you close it, or if it crashes, they are lost to you, so download what you want to keep.</li>
        <li>We write nothing to your disk until you download it. Your browser may move large files to temporary files of its own, and we do not know when it deletes those.</li>
        <li>The voice recorder only listens after you press its button and your browser allows it. It stops listening when the recording ends.</li>
        <li>The screen recorder is the only tool that can see your screen. After you press “Start recording”, your browser asks each time what to share: a screen, a window or a tab. It uses your microphone only if its switch is on, which it is at first, and your browser allows it. Both are released when the recording ends.</li>
        <li>The site never uses your camera itself. On a phone, some tools have a button that opens the camera app of your device. The tool then gets only the photo that you take, like any other file you choose.</li>
        <li>File names, what is in your files, and passwords are not stored or logged.</li>
      </ul>
      <Heading>What is stored</Heading>
      <p>Your browser remembers some choices, such as a format or the dark look. If you turn it on in the invoice generator, it also remembers the details of your business. All of this stays on your device. <Link as={RouterLink} href="/cookies/">See what it is, and how to remove it</Link></p>
      <Heading id="who">Who can see what</Heading>
      <p>Your files stay with you. But opening any website leaves some traces, and you should know who can see them. This site has no ads, no statistics and no code that reports to other companies.</p>
      <WhoSees />
      <Heading>What we do with it</Heading>
      <p>We do not try to find out who visits the site, and we do not sell data. We use what you write to us to answer you and to fix problems.</p>
      <p>To ask what we have from you, or to have your messages corrected or deleted, write to <MailLink />. We cannot look up a visit, since the site has no accounts. You may also have the right to complain to the data protection authority of your country.</p>
      <Heading>Children</Heading>
      <p>The site asks nobody for personal data, and that includes children.</p>
      <Heading id="check">Check it yourself</Heading>
      <ol>
        <li>Open any tool, then open the developer tools of your browser with F12, or Command, Option and I on a Mac.</li>
        <li>Go to the Network tab and choose a file on the page.</li>
        <li>Use the tool and watch the list. You will only see parts of this site being downloaded with “GET”. Nothing is sent.</li>
      </ol>
      <Callout>There is also a lock on the door. This site tells your browser to block any connection to another address, with a rule called a Content Security Policy. You can read it in the Network tab, in the response headers of this page: it says connect-src 'self'.</Callout>
    </TextPage>
  );
}
