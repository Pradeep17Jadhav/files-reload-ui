import type { Guide } from "../guide";

export default {
  title: "Add page numbers to a PDF, free",
  description: "Add page numbers to a PDF online. Choose the style, position, first number and pages. Works for several PDFs at once. Free, no sign-up, no upload.",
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
    ["How do I leave out the cover page?", "Choose “Chosen pages” and type the others, such as 2-20. Set the first number to what page 2 should show. For a cover and a table of contents, leave out two pages in the same way. Type 1 as the first number if the page after the cover should count as page 1."],
    ["Can the numbers start at another number?", "Yes. Type it as “First number”. This helps when a document has several parts. If part one ends with page 24, let part two begin with 25. Page references then fit the whole document."],
    ["Can I remove page numbers that are there already?", "No, they are part of the page. You can hide them by cropping the edge with Crop PDF. Check that nothing important is cut off with them, such as a footnote. After cropping, you can add your own numbers here."],
    ["How do I number the pages as “Page 1 of 10”?", "Choose that style. The total is counted for you, in every file. The other styles are a plain number, “Page 1” and “1 / 10”. The total is helpful for printed papers, since a missing sheet is noticed at once."],
    ["Will the numbers cover my text?", "They stand in the margin you choose. Check the preview, and change the place, the text size or the distance from the edge if they come too close. Most documents have them at the bottom, in the middle or on the right. The preview shows the real page with its number."],
    ["Can I number several PDFs at once?", "Yes. Drop them together. Each file is numbered on its own, from the first number that you set. The style and the place are the same for all of them, which suits a set of reports or course papers."],
  ],
  related: ["watermark-pdf", "merge-pdf", "rearrange-pdf", "pages-per-sheet"],
} satisfies Guide;
