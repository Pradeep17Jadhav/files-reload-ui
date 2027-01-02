import type { Guide } from "../guide";

export default {
  title: "Rearrange PDF pages free, no upload",
  description: "Rearrange PDF pages by dragging them. Move, rotate, delete or add blank pages, then save the new order. Free online, no sign-up, no upload.",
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
    ["How do I move a page to the front of a PDF?", "Drag it to the first place. In a long file, select it, type 1 beside “Move to position” and press “Move”. This is the quickest way to put a cover or a table of contents in front of a report."],
    ["Can I move several pages at once?", "Yes. Select them first, and then drag one of them. The others come along. They keep their order among each other. This helps to move a whole chapter in one go."],
    ["How do I drag pages on a phone?", "Hold a page for a moment until it lifts, and then move it. The buttons below each page do the same. Without that short wait, your finger scrolls the list as usual."],
    ["Can I undo a mistake?", "“Undo all changes” brings back the pages as they were. Your own file on your device is never changed. You can try an order, look at it, and go back as often as you like."],
    ["Can I add a blank page between two others?", "Yes. Add one and drag it to its place. This helps when a chapter should begin on the right side of a printed book. The blank page gets the size of the page before it, so that it prints on the same paper."],
    ["Can I turn a single page that lies on its side?", "Yes. Use the turn button of that page. All other pages stay as they are. The turn is saved in the PDF, so the page is upright in every reader and on paper."],
    ["Can I put pages of another PDF in between?", "Not here, since this tool opens one file. Merge PDF lets you drag pages of several files among each other. Put the files together there first. After that, you can come back here for the fine work."],
  ],
  related: ["merge-pdf", "remove-pages", "extract-pages", "rotate-pdf"],
} satisfies Guide;
