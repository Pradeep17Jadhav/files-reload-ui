import type { Guide } from "../guide";

export default {
  title: "Merge PDF files and images free, no upload",
  how: "How to merge PDF files",
  steps: [
    "Drop your PDFs and pictures on the page, or choose them from your device.",
    "Drag the files or single pages into the order you want. The preview shows the PDF as it will be.",
    "Press “Merge into one PDF”, look through the result and download it.",
  ],
  facts: [
    ["Opens", "PDF, JPG, PNG, WebP, HEIC, TIFF, SVG and other pictures"],
    ["Saves", "One PDF"],
    ["Number of files", "No fixed limit. It depends on the memory of your device"],
  ],
  questions: [
    ["Does merging make my PDF look worse?", "No. PDF pages are copied as they are, so text stays sharp and can still be selected."],
    ["Can I merge a PDF with JPG or PNG pictures?", "Yes. Each picture becomes a page, in the size of your PDF pages or in another size that you choose."],
    ["Can I merge PDFs that have a password?", "Not directly. Remove the password with Unlock PDF first, if you know it, and then merge the copy."],
    ["How do I merge only some pages?", "Take the pages you need out with Extract pages first, or remove the others from the merged PDF with Remove pages."],
  ],
  related: ["split-pdf", "rearrange-pdf", "compress-pdf", "images-to-pdf"],
} satisfies Guide;
