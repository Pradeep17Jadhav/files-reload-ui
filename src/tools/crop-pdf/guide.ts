import type { Guide } from "../guide";

export default {
  title: "Crop PDF and trim margins, free",
  how: "How to crop a PDF",
  steps: [
    "Drop your PDF on the page.",
    "Drag the edges of the area, or type how much to cut from each side.",
    "Choose all pages or only some, press “Crop PDF” and download the file.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Crops", "All pages in the same way, or chosen pages"],
    ["Quality", "Text stays text, and nothing is drawn again"],
  ],
  questions: [
    ["Is the cropped part deleted from the file?", "No, it is only hidden, and others can bring it back. To really remove something private, use Redact PDF."],
    ["How do I cut white margins for reading on a phone?", "Drag the area close to the text. All pages are cropped the same way, so look at a few of them first."],
    ["Will a cropped page still print on A4?", "Yes, the printer scales it to the paper. To give the page a new size in the file, use Resize PDF pages after that."],
  ],
  related: ["resize-pdf", "rotate-pdf", "redact-pdf", "pages-per-sheet"],
} satisfies Guide;
