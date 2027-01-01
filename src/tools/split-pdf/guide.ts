import type { Guide } from "../guide";

export default {
  title: "Split PDF by pages or ranges, free",
  how: "How to split a PDF",
  steps: [
    "Drop your PDF on the page, or choose it from your device.",
    "Click the pages you want, type ranges such as 1-3, 4-10, or choose “Every few pages” or “One file per page”.",
    "Press “Split PDF”. Download the files one by one, or all together as a ZIP.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Saves", "One PDF for each range, page or group of pages"],
    ["Quality", "Pages are copied as they are"],
  ],
  questions: [
    ["How do I split a PDF into single pages?", "Choose “One file per page” and press “Split PDF”. You get every page as its own PDF, and can download them all in one ZIP."],
    ["Can I split a PDF by page ranges?", "Yes. Each range that you type becomes a file, so 1-3, 4-10 makes two files."],
    ["Does splitting lower the quality?", "No. The pages are not drawn again, so text, links and pictures look as they did."],
    ["How do I save only a few pages as one file?", "Use Extract pages. It puts all the pages you choose into one new PDF."],
  ],
  related: ["extract-pages", "merge-pdf", "remove-pages", "rearrange-pdf"],
} satisfies Guide;
