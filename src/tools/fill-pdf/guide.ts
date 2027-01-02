import type { Guide } from "../guide";

export default {
  title: "Fill in PDF forms free, no upload",
  description: "Fill in PDF forms online: type text, tick boxes and choose from lists, then save the filled form. Free, no sign-up, and answers are never uploaded.",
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
    ["Why does it say that my PDF has no fields?", "It may be a scan, or only look like a form. Then there is nothing to type into. Put fields on it with Create PDF form first. This is common with forms that were made in Word and saved as PDF without fields. Printing and writing by hand works too, of course."],
    ["Can others change my answers?", "They can in most PDF readers. Turn on “Make the answers permanent”, and they become part of the page. Keep a copy that can still be changed for yourself, in case you find a mistake later."],
    ["Are my answers sent to anyone?", "No. They stay in your browser, and are only saved in the file you download. This matters for forms with a tax number, a bank account or health details. Close the page when you are done, and nothing is left behind in it."],
    ["How do I sign the form after that?", "Fill it in first, then open the result in Sign PDF and put your signature on it. Do not add the signature before, since fields can lie on top of it."],
    ["Can I save a half filled form and go on later?", "Yes. Save the form, and open the saved file here again. Your answers are in its fields, unless you made them permanent. This is useful for long applications, when you first have to look up a number or a date."],
    ["Can I fill in a form on my phone?", "Yes. The fields are shown as a list, which is easier to use on a small screen than the page itself. No app is needed. Turn the phone sideways to see more of the page next to your answers."],
    ["What does “Required” beside a field mean?", "Whoever made the form wants an answer there. Fill it in, or the form may be sent back to you. The form can still be saved without it, so that you can go on later."],
  ],
  related: ["sign-pdf", "create-pdf-form", "protect-pdf", "pdf-details"],
} satisfies Guide;
