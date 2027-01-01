import type { Guide } from "../guide";

export default {
  title: "Repair PDF that does not open, free",
  how: "How to repair a damaged PDF",
  steps: [
    "Drop the PDF that does not open.",
    "Look at the preview, if pages could be read.",
    "Press “Repair PDF”, download the file and look through its pages.",
  ],
  facts: [
    ["Opens", "Damaged PDFs, several at once"],
    ["Brings back", "What can still be read"],
    ["Cannot bring back", "Parts that are missing from the file"],
  ],
  questions: [
    ["Can every damaged PDF be repaired?", "No. If half of a file is missing, for example after a download that broke off, that half is gone. Download or ask for the file again if you can."],
    ["Why does my PDF not open?", "The usual reasons are a broken download, a faulty USB stick, or a file that is not really a PDF. If it asks for a password, use Unlock PDF."],
    ["What if no damage is found?", "The file is written again in a clean way. This can still help with a reader or a printer that did not like it."],
  ],
  related: ["unlock-pdf", "compress-pdf", "pdf-to-images", "merge-pdf"],
} satisfies Guide;
