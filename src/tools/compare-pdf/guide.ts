import type { Guide } from "../guide";

export default {
  title: "Compare PDF files and see changes, free",
  how: "How to compare two PDF files",
  steps: [
    "Drop the older PDF and then the newer one.",
    "Go through the pages with changes. Removed text, new text and changed looks are marked.",
    "Press “Save report” for a PDF with all the changes.",
  ],
  facts: [
    ["Opens", "Two PDFs"],
    ["Finds", "Changed words, pictures, lines and colors, and new or removed pages"],
    ["Saves", "A PDF report of the pages that differ"],
  ],
  questions: [
    ["Does it compare text or how the pages look?", "Both. You can turn off “Also compare how it looks” to see only changed text."],
    ["Can it compare two scans?", "It sees where the pages look different. To compare the words, run both through OCR PDF first."],
    ["What if a page was added in the middle?", "The page is shown as new, and the pages after it are still matched with the right ones."],
    ["Can I check a contract with this?", "It shows you what changed from one version to the next. Still read the final text yourself before you sign."],
  ],
  related: ["diff-checker", "redact-pdf", "merge-pdf", "ocr-pdf"],
} satisfies Guide;
