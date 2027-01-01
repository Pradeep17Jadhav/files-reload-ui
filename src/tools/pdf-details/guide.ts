import type { Guide } from "../guide";

export default {
  title: "Edit PDF details title and author, free",
  how: "How to change or remove PDF metadata",
  steps: [
    "Drop your PDF on the page to see its details.",
    "Change the title, author and other fields, or turn on “Remove all details”.",
    "Press “Save details” and download the file.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["You can change", "Title, author, subject, keywords and the programs that made it"],
    ["Shows", "When it was created and last changed"],
  ],
  questions: [
    ["What does a PDF say about me?", "Often your name as the author, the program you used, and when you wrote it. You see it here as soon as you open the file."],
    ["Does “Remove all details” remove everything?", "It removes the title, author, dates, programs and hidden copies of them. Names in the text stay, so use Redact PDF for those."],
    ["Why does a browser tab show the wrong title for my PDF?", "It shows the title from the details, which often comes from an old template. Change “Title” here to fix it."],
  ],
  related: ["redact-pdf", "protect-pdf", "remove-metadata", "compress-pdf"],
} satisfies Guide;
