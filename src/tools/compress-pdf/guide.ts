import type { Guide } from "../guide";

export default {
  title: "Compress PDF to 100 KB, 1 MB or less, free",
  how: "How to compress a PDF",
  steps: [
    "Drop one or more PDFs on the page.",
    "Choose a strength, or press “To a file size” and pick a limit such as 200 KB or 2 MB.",
    "Press “Compress PDF”, compare the pages before and after, and download the smaller file.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Strengths", "Light, balanced and strong"],
    ["Common limits", "100 KB, 200 KB, 500 KB, 1, 2, 5, 10 and 14 MB, or your own"],
  ],
  questions: [
    ["How do I compress a PDF to 100 KB or 200 KB?", "Press “To a file size” and pick the limit. If a file cannot get that small without being ruined, you get the smallest good result and a note that says so."],
    ["Does the text stay sharp?", "Yes. Only the pictures inside the PDF are made smaller. Text stays text, and can still be searched and copied."],
    ["Why did my PDF hardly get smaller?", "It probably has few large pictures. A file that is mostly text is small already, so there is little left to save."],
    ["Can I put several files under one size limit?", "Yes, with Make files fit a limit. It joins PDFs and pictures into one PDF below the size you choose."],
  ],
  related: ["fit-size", "merge-pdf", "compress-image", "split-pdf"],
} satisfies Guide;
