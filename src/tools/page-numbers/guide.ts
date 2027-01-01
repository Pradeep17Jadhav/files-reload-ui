import type { Guide } from "../guide";

export default {
  title: "Add page numbers to a PDF, free",
  how: "How to add page numbers to a PDF",
  steps: [
    "Drop one or more PDFs on the page.",
    "Choose a style, the place on the page and the first number.",
    "Check the preview, press “Add page numbers” and download the file.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Styles", "1, Page 1, 1 / 10, and Page 1 of 10"],
    ["You can set", "Place, first number, pages, text size, margin and color"],
  ],
  questions: [
    ["How do I leave out the cover page?", "Choose “Chosen pages” and type the others, such as 2-20. Set the first number to what page 2 should show."],
    ["Can the numbers start at another number?", "Yes. Type it as “First number”. This helps when a document has several parts."],
    ["Can I remove page numbers that are there already?", "No, they are part of the page. You can hide them by cropping the edge with Crop PDF."],
    ["How do I number the pages as “Page 1 of 10”?", "Choose that style. The total is counted for you, in every file."],
    ["Will the numbers cover my text?", "They stand in the margin you choose. Check the preview, and change the place, the text size or the distance from the edge if they come too close."],
    ["Can I number several PDFs at once?", "Yes. Drop them together. Each file is numbered on its own, from the first number that you set."],
  ],
  related: ["watermark-pdf", "merge-pdf", "rearrange-pdf", "pages-per-sheet"],
} satisfies Guide;
