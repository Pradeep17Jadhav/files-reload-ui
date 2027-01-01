import type { Guide } from "../guide";

export default {
  title: "Pages per sheet 2 or 4 PDF pages in 1, free",
  how: "How to print several PDF pages on one sheet",
  steps: [
    "Drop one or more PDFs on the page.",
    "Choose how many pages go on a sheet, or “Booklet to fold”.",
    "Choose the paper, the margin and lines around the pages.",
    "Press “Create sheets”, download the PDF and print it.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Pages on a sheet", "2, 4, 6, 8, 9 or 16"],
    ["Paper", "A3, A4, A5, US Letter, Legal and Tabloid"],
  ],
  questions: [
    ["How do I print a booklet?", "Choose “Booklet to fold”. Print on both sides, flipped on the short edge, and fold the sheets in the middle."],
    ["Can I put the same page on a sheet several times?", "Yes. Choose “The same page again and again”, for example for labels or flyers to cut."],
    ["Is this better than the setting of my printer?", "It gives the same result on every printer, and you see it before you print. You can also send the finished PDF to a copy shop."],
  ],
  related: ["resize-pdf", "merge-pdf", "page-numbers", "crop-pdf"],
} satisfies Guide;
