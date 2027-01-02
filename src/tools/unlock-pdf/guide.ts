import type { Guide } from "../guide";

export default {
  title: "Unlock PDF and remove its password, free",
  description: "Remove the password from a PDF that you can open, and save a copy without it. Works for several files. Free, no sign-up, nothing is uploaded.",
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
    ["Can I unlock a PDF without its password?", "No. Only the password that you type is tried. This tool does not guess or break passwords. If you forgot it, ask whoever sent you the file. Strong encryption such as AES-256 cannot be broken in any useful time."],
    ["How do I open my bank statement without typing the password each time?", "Unlock it here once, with the password your bank told you, and keep the copy in a safe place. The same works for payslips, e-Aadhaar files and insurance papers. Anyone with the copy can read it, so do not send it around."],
    ["Does unlocking change the pages?", "No. Only the lock is taken off. Text, pictures and links stay the same. The copy can be printed, merged and compressed like any other PDF. Most tools only work with files that are not locked."],
    ["Why do I need a password for a file that opens without one?", "Some PDFs open freely, but are locked against changes. That lock has a password of its own, which its author knows. With it, printing or copying may also be switched off. Ask the author for it if you need to change the file."],
    ["Is my password sent anywhere?", "No. It is used in your browser to open the file, and is not saved. It is gone when you leave the page. This is important for bank statements, since file and password together are all that anyone would need."],
    ["Why is my password not accepted?", "Check capital letters and spaces. Banks often use a pattern, such as part of your name and your date of birth, and explain it in the email with the file. Also make sure that the keyboard has the right language, and try to type it instead of pasting. An extra space at the end is easy to miss."],
  ],
  related: ["protect-pdf", "merge-pdf", "compress-pdf", "repair-pdf"],
} satisfies Guide;
