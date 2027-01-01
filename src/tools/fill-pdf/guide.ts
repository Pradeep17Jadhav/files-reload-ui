import type { Guide } from "../guide";

export default {
  title: "Fill in PDF forms free, no upload",
  how: "How to fill in a PDF form",
  steps: [
    "Drop the PDF form on the page.",
    "Type your answers in the list, or click a field on the page to jump to it.",
    "Press “Save the form” and download the filled form.",
  ],
  facts: [
    ["Opens", "PDF forms with fields, one at a time"],
    ["Fields", "Text, checkboxes, choices and lists"],
    ["Languages", "Any letters. Those that PDF fonts lack are shown as a picture"],
  ],
  questions: [
    ["Why does it say that my PDF has no fields?", "It may be a scan, or only look like a form. Then there is nothing to type into. Put fields on it with Create PDF form first."],
    ["Can others change my answers?", "They can in most PDF readers. Turn on “Make the answers permanent”, and they become part of the page."],
    ["Are my answers sent to anyone?", "No. They stay in your browser, and are only saved in the file you download."],
    ["How do I sign the form after that?", "Fill it in first, then open the result in Sign PDF and put your signature on it."],
  ],
  related: ["sign-pdf", "create-pdf-form", "protect-pdf", "pdf-details"],
} satisfies Guide;
