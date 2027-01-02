import type { Guide } from "../guide";

export default {
  title: "Compress PDF to 100 KB, 1 MB or less, free",
  description: "Compress PDF files online to 100 KB, 200 KB, 1 MB or any size. Text stays sharp, photos get smaller. Free, no sign-up, and nothing is uploaded.",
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
    ["How do I compress a PDF to 100 KB or 200 KB?", "Press “To a file size” and pick the limit. If a file cannot get that small without being ruined, you get the smallest good result and a note that says so. This is the usual way to get a PDF below the limit of a job portal, a visa form or an exam application. Check that stamps and signatures can still be read before you send it."],
    ["Does the text stay sharp?", "Yes. Only the pictures inside the PDF are made smaller. Text stays text, and can still be searched and copied. That is why a compressed contract or CV still prints well. Only photos and scanned pages lose some detail, and you can compare each page before and after."],
    ["Why did my PDF hardly get smaller?", "It probably has few large pictures. A file that is mostly text is small already, so there is little left to save. Fonts and lines take little room. If the file has to be smaller all the same, remove pages that nobody needs, or split the PDF into two files."],
    ["Can I put several files under one size limit?", "Yes, with Make files fit a limit. It joins PDFs and pictures into one PDF below the size you choose. This helps when a form takes one upload, but asks for your ID, photo and certificates together."],
    ["Which strength should I choose?", "“Balanced” suits most files. Take “Light” for something you want to print, and “Strong” when the size matters more than the photos. You can try one after the other, since your original file is never changed. The size before and after is shown for each result."],
    ["Can I compress a scanned PDF?", "Yes, and scans often shrink the most, since every page is one large picture. Look at the small print in the result before you send it. A scan of 10 pages can go from many MB to a few hundred KB. Scans in color shrink more than those that were black and white from the start."],
    ["Can I compress several PDFs at once?", "Yes. Drop them together. Each one is made smaller on its own, and you can download them all as one ZIP. This saves time with a whole folder of scans or invoices. The same strength or limit is used for each file."],
  ],
  related: ["fit-size", "merge-pdf", "compress-image", "split-pdf"],
} satisfies Guide;
