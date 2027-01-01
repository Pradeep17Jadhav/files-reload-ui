import type { Guide } from "../guide";

export default {
  title: "Redact PDF and really remove the text, free",
  how: "How to redact a PDF",
  steps: [
    "Drop your PDF on the page.",
    "Drag over everything that should go, or use “Find words” to mark every place with a name or number.",
    "Press “Redact PDF”. Look through all pages before you share the file.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Pages with a box", "Become pictures of 200 DPI"],
    ["Also removed", "Details, bookmarks, attachments and form fields"],
  ],
  questions: [
    ["Can somebody bring back what is under the black boxes?", "No. Pages with a box are turned into pictures, so the text and pictures below the boxes are not in the new file any more."],
    ["Why can I not select the text on some pages now?", "Those are the pages with a box. They are pictures now, which is what makes the removal safe. All other pages keep their text."],
    ["Does “Find words” work in a scan?", "No, a scan has no text to search. Draw the boxes yourself, or make it searchable with OCR PDF first and check every hit."],
    ["Is this safer than a black box in a PDF editor?", "Yes, if the editor only draws a box on top. Then the words are still in the file, and anyone can copy them."],
    ["Can I black out a name everywhere at once?", "Yes. Type it under “Find words” and press “Mark”. Every place where it stands gets a box. Look for other spellings too."],
    ["What else is taken out of the file?", "Details such as the author, bookmarks, attachments and form fields, in the whole file. They can hold names that you do not see on the pages."],
    ["Can I undo a redaction later?", "No, and that is the point of it. Keep your original file in a safe place, and share only the new one."],
  ],
  related: ["pdf-details", "protect-pdf", "blur-faces", "compare-pdf"],
} satisfies Guide;
