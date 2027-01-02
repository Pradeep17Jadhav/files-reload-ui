import type { Guide } from "../guide";

export default {
  title: "Resize PDF pages to A4, Letter or any size",
  description: "Resize PDF pages to A4, A3, A5, US Letter, Legal or a custom size in mm or inches. Content is scaled to fit. Free, no sign-up, no upload.",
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
    ["How do I change a PDF from Letter to A4?", "Choose A4 as the page size. What is on the page is scaled to fit, and keeps its shape. US Letter is a bit wider and shorter than A4, so narrow strips stay empty at the top and bottom. This avoids cut off lines when a document from the US is printed in India or Europe."],
    ["Is anything cut off?", "No. The whole page is made larger or smaller. If the shape differs, you get a little more room on two sides. Nothing is pulled out of shape. To fill the whole paper, crop the margins with Crop PDF first."],
    ["Does this make the file smaller in MB?", "No, this is about the size of the paper. For a smaller file, use Compress PDF. Many forms ask for a “smaller PDF” and mean KB or MB. Text, photos and links stay as they are here."],
    ["Can I make a PDF larger for printing on A3?", "Yes. Choose A3. Text and lines stay sharp at any size, while small photos can look soft. An A4 page becomes twice as large in area on A3, which is good for plans, posters and tables with small print."],
    ["What can I do when my PDF has pages of different sizes?", "Choose one page size, such as A4. Every page is then fitted to it, and the PDF prints evenly. This often happens when scans, slides and letters were merged into one file."],
    ["Can I use my own size in mm or inches?", "Yes. Choose your own size, type width and height, and press “Resize PDF”. This is useful for labels, cards and slides that need an unusual page size. Percent works too, if you only want it a little larger or smaller."],
  ],
  related: ["crop-pdf", "pages-per-sheet", "compress-pdf", "rotate-pdf"],
} satisfies Guide;
