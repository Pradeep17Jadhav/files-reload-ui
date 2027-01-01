import type { Guide } from "../guide";

export default {
  title: "Remove pages from PDF, free, no upload",
  how: "How to delete pages from a PDF",
  steps: [
    "Drop your PDF on the page.",
    "Click the pages that should go, or type their numbers, such as 2, 5-8.",
    "Press “Remove pages” and download the PDF without them.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Saves", "One PDF with the pages that are left"],
    ["Limit", "At least one page has to stay"],
  ],
  questions: [
    ["How do I delete a blank page from a PDF?", "Find it among the small pictures of the pages, click it and press “Remove pages”."],
    ["Can I delete many pages at once?", "Yes. Type ranges, such as 10-45, 50, and all of them are marked in one go."],
    ["Are the removed pages really gone?", "They are not in the new file. Your original still has them, so keep it if you may need them again."],
    ["Can I also change the order?", "Yes. You can drag the pages that stay. Rearrange PDF pages has more for that, such as turning pages."],
  ],
  related: ["extract-pages", "rearrange-pdf", "split-pdf", "merge-pdf"],
} satisfies Guide;
