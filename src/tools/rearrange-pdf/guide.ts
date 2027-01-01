import type { Guide } from "../guide";

export default {
  title: "Rearrange PDF pages free, no upload",
  how: "How to change the order of PDF pages",
  steps: [
    "Drop your PDF on the page. Every page appears as a small picture.",
    "Drag pages to their new place. Select pages to turn, delete or move them together, or add a blank page.",
    "Press “Save PDF” and download the new file.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Also does", "Turn, delete and resize pages, and add blank ones"],
    ["Quality", "Pages are copied as they are"],
  ],
  questions: [
    ["How do I move a page to the front of a PDF?", "Drag it to the first place. In a long file, select it, type 1 beside “Move to position” and press “Move”."],
    ["Can I move several pages at once?", "Yes. Select them first, and then drag one of them. The others come along."],
    ["How do I drag pages on a phone?", "Hold a page for a moment until it lifts, and then move it. The buttons below each page do the same."],
    ["Can I undo a mistake?", "“Undo all changes” brings back the pages as they were. Your own file on your device is never changed."],
  ],
  related: ["merge-pdf", "remove-pages", "extract-pages", "rotate-pdf"],
} satisfies Guide;
