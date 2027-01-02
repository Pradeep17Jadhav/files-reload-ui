import type { ReactNode } from "react";
import { Link } from "uireload/components/link";
import { Text } from "uireload/components/text";
import { T } from "../text/en";
import { Contents } from "./Contents";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

const To = ({ href, children }: { href: string; children: string }) => <Link as={RouterLink} href={href}>{children}</Link>;

/** Each `id` is the address of a question, as in `/faq/#heic`. */
interface Part { id: string; title: string; questions: readonly { id: string; ask: string; answer: ReactNode }[] }

const PARTS: readonly Part[] = [
  {
    id: "privacy", title: "Files and privacy", questions: [
      { id: "upload", ask: "Are my files uploaded?", answer: <>No. The tools run in your browser, and your files stay on your device. <To href="/privacy/#check">Check it yourself</To></> },
      { id: "see", ask: "Can you see what I do here?", answer: <>Not your files, and not what you do with them. Like with any website, some others can see that you were here. <To href="/privacy/#who">Who can see what</To></> },
      { id: "sensitive", ask: "Can I use it for contracts, bank statements or medical papers?", answer: <>They are not sent anywhere, so for privacy it is like a program on your computer. Extensions of your browser may be able to read pages, so use a private window without them. On a shared device, remember that downloaded files stay there.</> },
      { id: "saved", ask: "What does the site remember, and how do I remove it?", answer: <>Options such as a format or a color, and presets that you save. The invoice generator also remembers the details of your business, but only if you turn that on. Files, their names and passwords are not remembered. <To href="/cookies/">There is a button to clear it</To></> },
    ],
  },
  {
    id: "results", title: "Results and quality", questions: [
      { id: "where", ask: "Where do my results go?", answer: <>They stay in the open tab until you download them. Then they are where your browser puts downloads, usually a folder with that name. A single picture or text can also be copied with a button, to paste it into another program. When you close the tab without downloading, or if it crashes, they are gone, and nobody can bring them back.</> },
      { id: "original", ask: "Is my original file changed?", answer: <>No. A tool always makes a new file, and never writes to the one you chose.</> },
      { id: "bigger", ask: "Why did my file get bigger?", answer: <>Tools for pictures and PDF files save with full quality, so that nothing gets worse. For a picture that was compressed a lot before, that can need more space. Use <To href="/compress-image/">Compress image</To> or <To href="/compress-pdf/">Compress PDF</To> afterwards, or <To href="/fit-size/">Make files fit a limit</To> when a form asks for a size.</> },
      { id: "different", ask: "Why does my result look or sound a little different?", answer: <>Formats such as JPG and MP3 leave out small details each time they are saved. Other programs can also show fonts and colors in their own way. Keep the original, so that you can always start again from it.</> },
      { id: "work", ask: "May I use the results for my work, or sell them?", answer: <>Yes, we ask for nothing and get no rights to them. You do need the right to use what is in the file, such as a song or a photo by someone else. <To href="/copyright/">More about copyright</To></> },
      { id: "signature", ask: "Is a signature from Sign PDF valid?", answer: <>It is a picture of your signature on the page, and not a digital signature with a certificate. Whether that is enough depends on the law and on who receives it, so ask them.</> },
    ],
  },
  {
    id: "files", title: "Kinds of files", questions: [
      { id: "heic", ask: "Can I open HEIC photos from an iPhone?", answer: <>Yes, in every image tool that takes photos. <To href="/convert-image/">Convert image</To> turns them into JPG or PNG, which open everywhere.</> },
      { id: "scanned", ask: "Why can I not select the text in my PDF?", answer: <>It is probably a scan, which is only a picture of a page. <To href="/ocr-pdf/">OCR PDF</To> reads the text and makes a PDF that you can search and copy from. It can make mistakes, and does not read handwriting well.</> },
      { id: "locked", ask: "My PDF has a password. What can I do?", answer: <>If you know it, <To href="/unlock-pdf/">Unlock PDF</To> makes a copy without it, which every tool can open. If you do not know it, we cannot open the file.</> },
      { id: "video", ask: "Can I use videos?", answer: <>Yes, for quick jobs. You can <To href="/trim-video/">trim a video</To>, <To href="/mute-video/">remove its sound</To> or <To href="/extract-audio/">save its sound</To>, and <To href="/screen-recorder/">record your screen</To>. Files of up to 1 GB work on a computer. Videos are not compressed or converted here, since that would keep your browser busy for very long.</> },
      { id: "office", ask: "Can I turn a Word file into a PDF?", answer: <>Not here. We found no way to do it well inside a browser. Word and most other office programs can save a PDF themselves.</> },
    ],
  },
  {
    id: "limits", title: "Limits and speed", questions: [
      { id: "size", ask: "How large can a file be?", answer: <>It depends on the memory of your device, since it does all the work. Pictures can have up to 200 million pixels. If a file is too large, the tool tells you.</> },
      { id: "many", ask: "Can I work on many files at once?", answer: <>Yes, in most tools. Choose or drop them together, and download them one by one or as one ZIP file. Some tools, such as Sign PDF, take one file at a time.</> },
      { id: "slow", ask: "Why does a tool take longer the first time?", answer: <>Some tools first download the program that does the work. For reading text, that is up to 10 MB for each language. Your browser normally keeps it for the next time.</> },
      { id: "count", ask: "Is there a limit per day?", answer: <>No. There is no account, so nothing is counted.</> },
    ],
  },
  {
    id: "browsers", title: "Browsers and phones", questions: [
      { id: "browser", ask: "Which browser do I need?", answer: <>A recent version of Chrome, Edge or Firefox. Safari should work too, but we have tested less there. Some things depend on the browser. For example, Firefox cannot write M4A files, so the tools offer other formats there.</> },
      { id: "phone", ask: "Does it work on a phone?", answer: <>The pages fit a phone, and you can drag and zoom with your fingers. Very large files may need a computer. The screen recorder only works on a computer, since phones do not let websites record the screen. So far we have tested phones less than computers.</> },
      { id: "offline", ask: "Does it work without a connection?", answer: <>Not reliably. A tool downloads its parts when you open it and when it first needs them. Your files are not sent in either case.</> },
      { id: "install", ask: "Do I have to install something?", answer: <>No. There is nothing to install, and no account to make.</> },
    ],
  },
  {
    id: "problems", title: "When something goes wrong", questions: [
      { id: "memory", ask: "It says that my device ran out of memory", answer: <>Close other tabs and programs, and try fewer or smaller files. A large PDF can be cut into parts with <To href="/split-pdf/">Split PDF</To> first.</> },
      { id: "unreadable", ask: "My file cannot be opened", answer: <>Try to open it in another program first. If that fails too, it may be damaged or not fully downloaded. For a PDF, try <To href="/repair-pdf/">Repair PDF</To>. Also, renaming a file does not change its format.</> },
      { id: "stuck", ask: "A tool does not load", answer: <>Check your connection and reload the page. If it still fails, try a private window, since an extension or a strict network can block parts of a site.</> },
      { id: "microphone", ask: "A recorder does not hear me", answer: <>Your browser asks whether this site may use the microphone. If you said no, allow it again in the settings next to the address of the page. Then check that the right microphone is chosen. In the screen recorder, the switch for the microphone also has to be on.</> },
      { id: "help", ask: "None of this helps", answer: <><To href="/contact/">Write to us</To>, and say which tool and browser you use and what you see. Please do not send the file.</> },
    ],
  },
];

/** All answers are open, so that the search of the browser finds them. */
export const Faq = () => (
  <TextPage title={T.footer.faq}>
    <Contents parts={PARTS} />
    {PARTS.map(({ id, title, questions }) => (
      <section key={id} className="questions">
        <Heading id={id}>{title}</Heading>
        {questions.map(({ id: own, ask, answer }) => <div key={own}><Text variant="h3" size="md" id={own}>{ask}</Text><p>{answer}</p></div>)}
      </section>
    ))}
  </TextPage>
);
