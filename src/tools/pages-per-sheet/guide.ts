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
    ["How do I print 2 pages on one A4 sheet?", "Choose 2 pages on each sheet and A4 as the paper. The two pages stand side by side, each a bit smaller than A5."],
    ["Will the text still be readable?", "With 2 or 4 pages on A4, nearly always. 9 or 16 pages suit slides with large letters better than full pages of text."],
    ["Can I add lines to cut or separate the pages?", "Yes. Turn on “Lines around the pages”. They show where each page ends."],
  ],
  related: ["resize-pdf", "merge-pdf", "page-numbers", "crop-pdf"],
} satisfies Guide;
