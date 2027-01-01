import type { Guide } from "../guide";

export default {
  title: "PDF to Excel or CSV, free, no upload",
  how: "How to convert a PDF table to Excel",
  steps: [
    "Drop a PDF with tables on the page.",
    "Look at the table that was found, and choose Excel or CSV.",
    "Press “Convert to Excel”, and compare the result with the PDF before you rely on it.",
  ],
  facts: [
    ["Opens", "PDF with text, several at once"],
    ["Saves", "Excel (XLSX) or CSV"],
    ["Works best for", "Simple tables, such as lists and bank statements"],
  ],
  questions: [
    ["Can I convert a bank statement to Excel?", "Yes, if it has text that you can select. The statement stays on your device. Compare the sums afterwards."],
    ["Why does it find no text in my PDF?", "It is probably a scan. Make it readable with OCR PDF first, and then convert that file."],
    ["Are merged cells kept?", "No. Rows and columns are found by the room between words, so merged cells and cells with several lines need some work afterwards."],
    ["Can all pages go into one sheet?", "Yes. Turn on “All pages in one table”. Otherwise each page gets a sheet of its own."],
  ],
  related: ["ocr-pdf", "extract-pages", "compare-pdf", "pdf-to-images"],
} satisfies Guide;
