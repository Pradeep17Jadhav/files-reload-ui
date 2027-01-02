import type { Guide } from "../guide";

export default {
  title: "Watermark PDF with text or a logo, free",
  description: "Add a text or logo watermark to a PDF. Set size, angle, opacity and pages, or repeat it over the page. Free, no sign-up, and no file is uploaded.",
  how: "How to add a watermark to a PDF",
  steps: [
    "Drop one or more PDFs on the page.",
    "Type a text, such as DRAFT, or choose a picture of your logo.",
    "Set its size, angle and opacity, and the pages it goes on.",
    "Press “Add watermark” and download the file.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Watermarks", "Text of up to 120 letters, or a picture"],
    ["You can set", "Size, opacity, angle, place, and repeat over the page"],
  ],
  questions: [
    ["How do I write CONFIDENTIAL across every page?", "Type the word, set the angle to about 45° and lower the opacity, so that the text below can still be read. Turn on repeat if the mark should cover the whole page. Words such as DRAFT, COPY or SAMPLE work the same way."],
    ["Can someone remove the watermark?", "With a PDF editor and some patience, yes. A watermark says what a file is, but it does not lock it. To stop others from opening the file at all, add a password with Protect PDF. Converting the pages to pictures also makes a mark harder to take out."],
    ["Can my logo have a clear background?", "Yes. A PNG, WebP or SVG with clear areas keeps them on the page. A logo saved as JPG has a white box around it, which Remove background can take away first."],
    ["Can I put a watermark on some pages only?", "Yes. Choose “Chosen pages” and click them or type their numbers. For example, mark only the first page of an offer, or leave the cover of a report clean."],
    ["Can I write the watermark in Hindi or another script?", "Yes. Letters that PDF fonts lack are added as a picture. They look right, but cannot be selected as text. The rest of the PDF is not changed, so its own text can still be searched and copied."],
    ["How strong should a watermark be?", "An opacity of 15 to 30% is a good start. It can be seen at once, and the text below stays easy to read. For printing, try one page first, since gray looks darker on some printers."],
  ],
  related: ["page-numbers", "protect-pdf", "watermark-image", "sign-pdf"],
} satisfies Guide;
