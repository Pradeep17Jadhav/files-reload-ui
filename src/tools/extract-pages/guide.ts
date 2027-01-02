import type { Guide } from "../guide";

export default {
  title: "Extract pages from PDF, free, no upload",
  description: "Extract pages from a PDF and save them as a new PDF or as one file per page. Pick pages by clicking or by number. Free, no sign-up, no upload.",
  how: "How to extract pages from a PDF",
  steps: [
    "Drop your PDF on the page.",
    "Click the pages you want, or type their numbers, such as 2, 5-8.",
    "Press “Extract pages” and download the new PDF.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Saves", "One PDF with your pages, or one file for each page"],
    ["Order", "Drag pages to choose the order they are saved in"],
  ],
  questions: [
    ["How do I save one page of a PDF?", "Click that page and press “Extract pages”. The new PDF has only this page. This is handy when somebody asks for one page of a contract, a certificate or a bank statement, and the rest is none of their business."],
    ["Can each page become its own file?", "Yes. Turn on “Save each page as its own file”. You can then download them together as a ZIP. The page number goes into the name of each file, so they stay in order on your device."],
    ["What is the difference to Split PDF?", "Extract pages takes the pages you choose, even if they are far apart. Split PDF cuts the whole file into parts. Use Extract pages for “only these”, and Split PDF for “everything, but in pieces”."],
    ["Is my original PDF changed?", "No. You always get a new file, and the one on your device stays as it is. You can take out other pages later in the same way."],
    ["Can I take pages out of several places in a PDF?", "Yes. Click them one after the other, or type them with commas, such as 1, 4-6, 12. They come out in this order, unless you drag them into another one."],
    ["Do the extracted pages keep their quality?", "Yes. They are copied and not drawn again, so text stays sharp and can be selected. Links and photos on the pages stay as they are too."],
    ["Can I send only one chapter of a book or report?", "Yes. Type its first and last page with a dash between them, such as 24-41, and you get a PDF with just that chapter. This makes the file smaller and easier to send by email or WhatsApp."],
  ],
  related: ["split-pdf", "remove-pages", "merge-pdf", "rearrange-pdf"],
} satisfies Guide;
