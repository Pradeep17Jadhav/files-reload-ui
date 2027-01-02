import type { Guide } from "../guide";

export default {
  title: "Edit PDF details title and author, free",
  description: "View and edit PDF metadata: change the title, author and keywords, or remove all details before you share a file. Free, no sign-up, no upload.",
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
    ["What does a PDF say about me?", "Often your name as the author, the program you used, and when you wrote it. You see it here as soon as you open the file. Companies have given away names of staff this way. Check it before you publish a PDF or send an application."],
    ["Does “Remove all details” remove everything?", "It removes the title, author, dates, programs and hidden copies of them. Names in the text stay, so use Redact PDF for those. Photos inside the PDF can have details of their own, which stay. Use Remove photo details before you put them in."],
    ["Why does a browser tab show the wrong title for my PDF?", "It shows the title from the details, which often comes from an old template. Change “Title” here to fix it. Search engines may show this title as well, so it is worth a look for every PDF on a website."],
    ["Can I change the date when a PDF was created?", "Not to another date. The dates are shown, and “Remove all details” takes them out of the file. The dates on your device, which show when the file was saved, are not part of the PDF."],
    ["Who can see the details of my PDF?", "Everyone who gets the file. Most PDF readers show them under “Properties”. In Adobe Reader it is under “File” and then “Properties”. Browsers show some of it too."],
    ["Does changing the title rename the file?", "No. The title is stored inside the PDF. The name of the file is something else, and you can change it on your device. Good titles say what the document is, such as “Offer for 12 chairs”, and not “Document1”."],
  ],
  related: ["redact-pdf", "protect-pdf", "remove-metadata", "compress-pdf"],
} satisfies Guide;
