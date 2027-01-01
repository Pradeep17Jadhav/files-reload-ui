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
    ["In which order are the files put together?", "In the order of the list. Drag a file to move all of it, or drag single pages, also from one file into another."],
    ["Can I merge PDFs on my phone?", "Yes. It works in the browser of the phone, without an app. Hold a page for a moment before you drag it, so that the list can still be scrolled."],
    ["What happens when my files have different page sizes?", "Every PDF page keeps its own size. You can also give any page another width and height before you merge."],
  ],
  related: ["split-pdf", "rearrange-pdf", "compress-pdf", "images-to-pdf"],
} satisfies Guide;
