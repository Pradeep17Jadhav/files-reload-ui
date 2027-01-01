import type { Guide } from "../guide";

export default {
  title: "Watermark PDF with text or a logo, free",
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
    ["How do I write CONFIDENTIAL across every page?", "Type the word, set the angle to about 45° and lower the opacity, so that the text below can still be read."],
    ["Can someone remove the watermark?", "With a PDF editor and some patience, yes. A watermark says what a file is, but it does not lock it."],
    ["Can my logo have a clear background?", "Yes. A PNG, WebP or SVG with clear areas keeps them on the page."],
    ["Can I put a watermark on some pages only?", "Yes. Choose “Chosen pages” and click them or type their numbers."],
    ["Can I write the watermark in Hindi or another script?", "Yes. Letters that PDF fonts lack are added as a picture. They look right, but cannot be selected as text."],
    ["How strong should a watermark be?", "An opacity of 15 to 30% is a good start. It can be seen at once, and the text below stays easy to read."],
  ],
  related: ["page-numbers", "protect-pdf", "watermark-image", "sign-pdf"],
} satisfies Guide;
