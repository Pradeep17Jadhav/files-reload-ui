import type { Guide } from "../guide";

export default {
  title: "Remove pages from PDF, free, no upload",
  description: "Delete pages from a PDF by clicking them or typing page numbers. Remove blank or unwanted pages and save a new PDF. Free, and nothing is uploaded.",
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
    ["How do I delete a blank page from a PDF?", "Find it among the small pictures of the pages, click it and press “Remove pages”. Blank pages often come from scanning both sides of the paper. Hold on for a second look before you save, since a page with a faint stamp can seem empty."],
    ["Can I delete many pages at once?", "Yes. Type ranges, such as 10-45, 50, and all of them are marked in one go. This is faster than clicking in long files. Single numbers and ranges can be mixed."],
    ["Are the removed pages really gone?", "They are not in the new file. Your original still has them, so keep it if you may need them again. If you share the new file, nobody can bring the deleted pages back from it. That is different from cropping or covering a page."],
    ["Can I also change the order?", "Yes. You can drag the pages that stay. Rearrange PDF pages has more for that, such as turning pages. The new order is saved in the same step, so you need no second tool for it."],
    ["Can I remove the first or the last page only?", "Yes. Click that page, or type its number, and press “Remove pages”. All the others stay as they are. This is useful for a cover sheet of a fax, an advertisement at the end, or the first page of a bank statement."],
    ["Does deleting pages make the file smaller?", "Usually, above all when those pages had large pictures. Pages that share fonts or pictures with others save less. Use Compress PDF on the result if the pages that are left still hold large photos."],
    ["Can I get a page back after I marked it?", "Yes. Click it once more. Nothing is removed until you press the button, and your own file is never changed. You can also start again with the original at any time."],
  ],
  related: ["extract-pages", "rearrange-pdf", "split-pdf", "merge-pdf"],
} satisfies Guide;
