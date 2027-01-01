import { Link } from "uireload/components/link";
import { Text } from "uireload/components/text";
import { T } from "../text/en";
import { GROUPS, groupPath, TOOLS, TOPICS, toolsOf } from "../tools/registry";
import { Contents } from "./Contents";
import { GROUP_ICONS } from "./groupIcons";
import { OWNER } from "./owner";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

const PARTS = {
  uses: "What people use it for", how: "How it works", tools: "What is in it", cost: "What it costs",
  built: "What it is built with", checked: "How it is checked", limits: "What it cannot do", who: "Who runs it",
};
const Part = ({ id }: { id: keyof typeof PARTS }) => <Heading id={id}>{PARTS[id]}</Heading>;
const To = ({ href, children }: { href: string; children: string }) => <Link as={RouterLink} href={href}>{children}</Link>;

export function About() {
  return (
    <TextPage title={T.footer.about}>
      <p>FilesReload has {TOOLS.length} free tools for PDF files, images, audio, video, text and code. They all run in your browser. Your files are never uploaded, so they never leave your device.</p>
      <Contents parts={Object.entries(PARTS).map(([id, title]) => ({ id, title }))} />

      <Part id="uses" />
      <p>It is for small jobs that come up every day, when you do not want to install a program or give a private file to a website:</p>
      <ul>
        <li>A form only takes files below 200 KB. <To href="/fit-size/">Make files fit a limit</To> finds the best quality that fits.</li>
        <li>A visa or passport photo needs an exact size. <To href="/crop-image/">Crop image</To> knows some of them.</li>
        <li>A contract has to be signed today. <To href="/sign-pdf/">Sign PDF</To> puts your signature on the page, without a printer.</li>
        <li>A bank statement should be shared, but not every line of it. <To href="/redact-pdf/">Redact PDF</To> removes what you cover.</li>
        <li>A good part of a song should become a ringtone. <To href="/trim-audio/">Trim audio</To> cuts it out.</li>
        <li>You want to show someone how a program works. <To href="/screen-recorder/">Screen recorder</To> films your screen, with your voice.</li>
        <li>Two versions of a file differ somewhere. <To href="/diff-checker/">Diff checker</To> shows each change.</li>
      </ul>

      <Part id="how" />
      <p>Many websites for files send them to a server, work on them there, and send the result back. Here it is the other way around: the tool comes to you.</p>
      <ol>
        <li>You open a tool. Your browser downloads the page and the program behind it from this site.</li>
        <li>You choose your files. Your browser reads them straight from your device.</li>
        <li>Your device does the work. Nearly every tool shows you the result while you choose.</li>
        <li>You download the result, or go on with it in another tool.</li>
      </ol>
      <p>Files and results belong to the open tab, and so does what you type, unless you ask the invoice generator to remember your business. When you close it, they are gone, so download what you want to keep.</p>

      <Part id="tools" />
      <div className="about-groups">
        {GROUPS.map((group) => (
          <section key={group}>
            <Text variant="h3" size="md">{GROUP_ICONS[group]} {T.groups[group]}</Text>
            <p>{T.group[group].text}</p>
            <ul>{TOPICS[group].map((topic) => <li key={topic}><To href={`${groupPath(group)}#${topic}`}>{T.topics[topic].title}</To></li>)}</ul>
            <strong><To href={groupPath(group)}>{T.group[group].door(toolsOf(group).length)}</To></strong>
          </section>
        ))}
      </div>

      <Part id="cost" />
      <p>Nothing. All tools are free, for yourself and for your work. There is also:</p>
      <ul>
        <li>no account, and no paid version with more in it</li>
        <li>no ads, and no code that follows you to other websites</li>
        <li>no mark of ours on your results</li>
        <li>no better quality that is kept back for people who pay</li>
      </ul>

      <Part id="built" />
      <p>Much of the hard work is done by open source software that many people already trust:</p>
      <ul>
        <li><strong>PDF files:</strong> PDFium, which also shows PDF files in Chrome, and QPDF</li>
        <li><strong>Pictures:</strong> MozJPEG, libwebp, libavif, libjxl and OxiPNG</li>
        <li><strong>Sound:</strong> LAME for MP3, libvorbis for OGG, and Signalsmith Stretch for speed and pitch</li>
        <li><strong>Reading text and codes:</strong> Tesseract for text, and ZXing-C++ for QR codes</li>
      </ul>
      <p>Some of these are large. Each one is only downloaded when a tool needs it, which keeps the rest of the site quick. <To href="/licenses/">See all of them, and who made them</To></p>

      <Part id="checked" />
      <ul>
        <li><strong>Automatic tests</strong> open the tools in real browsers, work on files and look at the results. Damaged, locked and very long files are among them.</li>
        <li><strong>Each of these tests watches the network.</strong> It fails if anything is sent, or if another website is contacted.</li>
        <li><strong>Your browser guards it too.</strong> The site tells it to block every connection to another address, with a rule called a Content Security Policy.</li>
      </ul>
      <p>You do not have to take our word for it. <To href="/privacy/#check">Check it yourself in a minute</To></p>

      <Part id="limits" />
      <ul>
        <li><strong>Very large files</strong> need a device with enough memory. A computer can do more than a phone.</li>
        <li><strong>Word, Excel and PowerPoint files</strong> cannot be turned into PDF. We found no way to do that well inside a browser.</li>
        <li><strong>Words that are already in a PDF</strong> cannot be rewritten. You can add to a page, cover parts of it, and fill in forms.</li>
        <li><strong>Videos</strong> can be trimmed and muted, but not compressed or converted. That would keep your browser busy for very long.</li>
        <li><strong>Without a connection</strong> the site does not work reliably, since tools are downloaded when you open them.</li>
        <li><strong>iPhone, iPad and Safari</strong> have not been tested enough. Most of our tests use Chrome, Edge and Firefox on a computer.</li>
      </ul>
      <p>No tool is perfect. <To href="/disclaimer/">See what to check before you rely on a result</To></p>

      <Part id="who" />
      <p>FilesReload is run by {OWNER.name}, {OWNER.address}. Questions, ideas and problems are welcome: <To href="/contact/">write to us</To>.</p>
    </TextPage>
  );
}
