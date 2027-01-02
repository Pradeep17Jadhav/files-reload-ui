import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { RouterLink } from "./RouterLink";
import { Heading, TextPage } from "./TextPage";

export function Disclaimer() {
  return (
    <TextPage title={T.footer.disclaimer} changed>
      <p>We work hard on these tools, but no software is free of mistakes. Keep your original files, and look at each result before you send it, print it or rely on it.</p>
      <Heading>No professional advice</Heading>
      <p>Nothing on this site is legal, medical, financial or other professional advice. Ask an expert when something important depends on it.</p>
      <Heading>What to check, tool by tool</Heading>
      <ul>
        <li><strong>Sign PDF</strong> puts a picture of your signature on a page. It is not a digital signature with a certificate. Ask the person who receives it whether that is enough.</li>
        <li><strong>Redact PDF, Blur faces and Remove photo details</strong> can miss something, above all when they search by themselves. Open the saved file and check it before you share it.</li>
        <li><strong>Protect PDF</strong> cannot bring back a lost password, and neither can we.</li>
        <li><strong>OCR PDF, PDF to Excel and Compare PDF</strong> can read letters and numbers wrongly or miss a difference. Check every figure that matters.</li>
        <li><strong>Repair PDF</strong> brings back what can still be read. Parts can be missing.</li>
        <li><strong>Sizes for passports, visas and websites</strong> follow what their owners published, and that can change. They only set the size of a picture. Check the official rules before you hand it in.</li>
        <li><strong>Remove background and Erase objects</strong> guess what belongs to what. Look at the edges, and at what was filled in.</li>
        <li><strong>BPM, key and loudness</strong> are measured by a program, and are estimates.</li>
        <li><strong>QR codes</strong> should be tried with a phone before you print them. Check where a code leads, and who gets the money, before you open a link or pay.</li>
        <li><strong>Invoice generator</strong> does the sums for you, but this is not tax advice. Check the tax rates, the GST rules, and what has to be on your invoice.</li>
        <li><strong>JWT decoder</strong> only reads a token. It does not check the signature, so it cannot tell whether the token is real.</li>
        <li><strong>Smaller files</strong> lose some quality when you choose a lower one. That cannot be undone without the original.</li>
      </ul>
      <Heading>Names of others</Heading>
      <p>The names of companies, websites, file formats and authorities only say what a tool works with. They belong to their owners. FilesReload is not connected with them, and they have not approved it.</p>
      <Heading>Links to other websites</Heading>
      <p>The projects that the bottom of the site links to are our own. Some pages also link to websites of others, such as the source code of a program. We do not control those and are not responsible for what they show or do.</p>
      <Heading>Responsibility</Heading>
      <p>How far we are responsible is in <Link as={RouterLink} href="/terms/#no-guarantee">the terms of use</Link>.</p>
    </TextPage>
  );
}
