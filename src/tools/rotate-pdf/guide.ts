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
  ],
  related: ["rearrange-pdf", "crop-pdf", "resize-pdf", "rotate-image"],
} satisfies Guide;
