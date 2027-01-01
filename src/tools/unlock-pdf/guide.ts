import type { Guide } from "../guide";

export default {
  title: "Unlock PDF and remove its password, free",
  how: "How to remove a password from a PDF",
  steps: [
    "Drop one or more locked PDFs on the page.",
    "Type the password of the file.",
    "Press “Unlock PDF” and download a copy that opens without it.",
  ],
  facts: [
    ["Opens", "PDFs with a password, several at once"],
    ["Needs", "The password of the file"],
    ["Saves", "The same PDF without a password"],
  ],
  questions: [
    ["Can I unlock a PDF without its password?", "No. Only the password that you type is tried. This tool does not guess or break passwords."],
    ["How do I open my bank statement without typing the password each time?", "Unlock it here once, with the password your bank told you, and keep the copy in a safe place."],
    ["Does unlocking change the pages?", "No. Only the lock is taken off. Text, pictures and links stay the same."],
  ],
  related: ["protect-pdf", "merge-pdf", "compress-pdf", "repair-pdf"],
} satisfies Guide;
