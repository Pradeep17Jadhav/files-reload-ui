import type { Guide } from "../guide";

export default {
  title: "Resize PDF pages to A4, Letter or any size",
  how: "How to change the page size of a PDF",
  steps: [
    "Drop one or more PDFs on the page.",
    "Choose a page size, type your own, drag the handles, or resize by percent.",
    "Press “Resize PDF” and download the file.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Sizes", "A3, A4, A5, US Letter, US Legal and more, or your own"],
    ["By percent", "10% to 400%"],
  ],
  questions: [
    ["How do I change a PDF from Letter to A4?", "Choose A4 as the page size. What is on the page is scaled to fit, and keeps its shape."],
    ["Is anything cut off?", "No. The whole page is made larger or smaller. If the shape differs, you get a little more room on two sides."],
    ["Does this make the file smaller in MB?", "No, this is about the size of the paper. For a smaller file, use Compress PDF."],
    ["Can I make a PDF larger for printing on A3?", "Yes. Choose A3. Text and lines stay sharp at any size, while small photos can look soft."],
    ["What can I do when my PDF has pages of different sizes?", "Choose one page size, such as A4. Every page is then fitted to it, and the PDF prints evenly."],
    ["Can I use my own size in mm or inches?", "Yes. Choose your own size, type width and height, and press “Resize PDF”."],
  ],
  related: ["crop-pdf", "pages-per-sheet", "compress-pdf", "rotate-pdf"],
} satisfies Guide;
