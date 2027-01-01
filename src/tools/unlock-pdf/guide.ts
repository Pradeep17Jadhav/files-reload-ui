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
    ["Why do I need a password for a file that opens without one?", "Some PDFs open freely, but are locked against changes. That lock has a password of its own, which its author knows."],
    ["Is my password sent anywhere?", "No. It is used in your browser to open the file, and is not saved. It is gone when you leave the page."],
    ["Why is my password not accepted?", "Check capital letters and spaces. Banks often use a pattern, such as part of your name and your date of birth, and explain it in the email with the file."],
  ],
  related: ["protect-pdf", "merge-pdf", "compress-pdf", "repair-pdf"],
} satisfies Guide;
