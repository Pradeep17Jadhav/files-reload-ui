import type { Guide } from "../guide";

export default {
  title: "Create PDF form with fillable fields, free",
  description: "Create a fillable PDF form online: add text fields, checkboxes and dropdown lists to any PDF. Free, no sign-up, and your file is never uploaded.",
  how: "How to make a fillable PDF form",
  steps: [
    "Drop the PDF that should become a form.",
    "Choose a kind of field and click the page to put it there, or drag to draw it.",
    "Give each field a name, and mark those that have to be filled in.",
    "Press “Save the form” and send the file to the people who should fill it in.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Fields", "Text, long text, checkbox and list of choices"],
    ["Works in", "PDF readers that can fill in forms"],
  ],
  questions: [
    ["Can I turn a scan or a Word file into a form?", "A scan works once it is a PDF. Save a Word file as PDF in Word first, and then put the fields on it here. Leave enough room for the answers when you design the page. Lines and boxes that are printed on it stay visible behind the fields."],
    ["Can I add a field for a signature?", "No. Only text, long text, checkboxes and lists can be added. People can sign the filled form with Sign PDF. Leave an empty line for it on the page. A real digital signature with a certificate needs another program."],
    ["How do I make a list to choose from?", "Add the field “List of choices” and type its choices, one on each line. This suits questions with few answers, such as a state, a size or a date to choose. People pick one of them from a dropdown list."],
    ["Where do the answers go?", "Only into the file of the person who fills it in. They send the file back to you, and nothing is collected online. To collect them, ask for the file by email, and say so on the form. For hundreds of answers, an online form is the better choice."],
    ["Do I need Adobe Acrobat to make a form?", "No. The fields are added here in your browser, and people can fill them in with common PDF readers or with Fill in PDF forms. Fields made here work with a mouse, a keyboard and on a phone. Try the finished form once yourself before you send it out."],
    ["Can I change the fields of a form that I made before?", "You can add more fields to it, but those that are in the file already cannot be moved here. Keep the PDF without fields, so that you can start again. It also helps to keep a list of the names that you gave the fields."],
    ["How do I make a field that must not be left empty?", "Turn on “Has to be filled in” for it. Many readers then show that an answer is missing. Mark only what you really need. Long forms with many required fields are often given up halfway."],
  ],
  related: ["fill-pdf", "sign-pdf", "merge-pdf", "images-to-pdf"],
} satisfies Guide;
