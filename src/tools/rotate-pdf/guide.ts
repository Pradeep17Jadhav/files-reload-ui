import type { Guide } from "../guide";

export default {
  title: "Rotate PDF and save it, free, no upload",
  how: "How to rotate a PDF and save it",
  steps: [
    "Drop one or more PDFs on the page.",
    "Choose right 90°, 180° or left 90°, for all pages or only some.",
    "Press “Rotate PDF” and download the file.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Turns", "90° right, 180° and 90° left"],
    ["Quality", "Nothing is drawn again, so nothing is lost"],
  ],
  questions: [
    ["How do I rotate only one page?", "Choose “Chosen pages” and type its number, or click the page."],
    ["Will the PDF stay rotated?", "Yes. The turn is saved in the file, so every reader and printer shows it that way."],
    ["Can I turn a page by only a few degrees?", "No, only by quarter turns. For a photo of paper that is not straight, use Scan to PDF."],
    ["How do I fix a scan that is upside down?", "Choose “180°” and press “Rotate PDF”. If only some pages are wrong, choose those pages first."],
    ["Why does my PDF open sideways every time?", "Turning the view in a PDF reader often changes nothing in the file. Here the turn is saved in the PDF itself."],
    ["Can I turn several PDFs in one go?", "Yes. Drop them together, and the same turn is used for all of them."],
  ],
  related: ["rearrange-pdf", "crop-pdf", "resize-pdf", "rotate-image"],
} satisfies Guide;
