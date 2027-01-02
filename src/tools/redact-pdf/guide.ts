import type { Guide } from "../guide";

export default {
  title: "Redact PDF and really remove the text, free",
  description: "Redact a PDF and black out names, numbers or pictures for good. Hidden text is really deleted from the file. Free, no sign-up, and no upload.",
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
    ["Can somebody bring back what is under the black boxes?", "No. Pages with a box are turned into pictures, so the text and pictures below the boxes are not in the new file any more. Copying, searching or opening the file in an editor finds nothing there. This is what sets redacting apart from drawing a black bar."],
    ["Why can I not select the text on some pages now?", "Those are the pages with a box. They are pictures now, which is what makes the removal safe. All other pages keep their text. If you need to search the whole document again, run OCR PDF on the redacted file. It only finds what is still visible."],
    ["Does “Find words” work in a scan?", "No, a scan has no text to search. Draw the boxes yourself, or make it searchable with OCR PDF first and check every hit. For scanned letters, go through each page slowly. Names often stand in the header, the footer and beside the signature too."],
    ["Is this safer than a black box in a PDF editor?", "Yes, if the editor only draws a box on top. Then the words are still in the file, and anyone can copy them. This mistake has made private data public more than once. To check any PDF, try to select and copy the text under the bar."],
    ["Can I black out a name everywhere at once?", "Yes. Type it under “Find words” and press “Mark”. Every place where it stands gets a box. Look for other spellings too. Names can be written with initials, in capitals, or broken over two lines. Account and phone numbers may have spaces in them."],
    ["What else is taken out of the file?", "Details such as the author, bookmarks, attachments and form fields, in the whole file. They can hold names that you do not see on the pages. So the author of the file and a comment in the margin do not give away what you covered."],
    ["Can I undo a redaction later?", "No, and that is the point of it. Keep your original file in a safe place, and share only the new one. Look through the new file once more before you send it, and give it another name than the original."],
  ],
  related: ["pdf-details", "protect-pdf", "blur-faces", "compare-pdf"],
} satisfies Guide;
