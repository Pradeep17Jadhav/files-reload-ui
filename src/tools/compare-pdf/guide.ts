import type { Guide } from "../guide";

export default {
  title: "Compare PDF files and see changes, free",
  description: "Compare two PDF files and see every change: removed and new text, pictures and pages, side by side. Save a PDF report. Free, and nothing is uploaded.",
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
    ["Does it compare text or how the pages look?", "Both. You can turn off “Also compare how it looks” to see only changed text. A changed logo, a moved line or another color is then not marked, which makes it easier to follow changes in a contract."],
    ["Can it compare two scans?", "It sees where the pages look different. To compare the words, run both through OCR PDF first. OCR PDF adds text that can be searched, and the changed words can be marked after that. Small mistakes in reading can show up as changes too."],
    ["What if a page was added in the middle?", "The page is shown as new, and the pages after it are still matched with the right ones. So one extra page does not make everything after it look different. A page that was taken out is shown in the same way."],
    ["Can I check a contract with this?", "It shows you what changed from one version to the next. Still read the final text yourself before you sign. Look closely at numbers, dates and names, where one letter matters. The report is handy to show others what was changed."],
    ["Which file should come first?", "The older one. What is only in the first file is marked as removed, and what is only in the second as new. Move the files to swap them. The names of the files do not matter, only their order."],
    ["What if nothing seems to have changed?", "Then the page says that no differences were found. With “Also compare how it looks” on, this covers pictures, lines and colors too. Two files can still differ in details that nobody sees, such as the date or the author. PDF details shows those."],
    ["Are my two files uploaded to be compared?", "No. Both are read and compared in your browser, so you can also use it for contracts and other private papers. Nothing is stored after you close the page, and you need no account."],
  ],
  related: ["diff-checker", "redact-pdf", "merge-pdf", "ocr-pdf"],
} satisfies Guide;
