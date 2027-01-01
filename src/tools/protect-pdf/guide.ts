import type { Guide } from "../guide";

export default {
  title: "Protect PDF with a password, free",
  how: "How to password protect a PDF",
  steps: [
    "Drop one or more PDFs on the page.",
    "Type a password twice. Longer is safer.",
    "Press “Protect PDF” and download the locked file.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Encryption", "AES-256"],
    ["Password", "Needed to open the file"],
  ],
  questions: [
    ["What if I forget the password?", "Nobody can open the file without it, and we cannot recover it. Write it down, and keep your original file."],
    ["Do you see my password?", "No. It is used on your device to lock the file, and it is never sent or saved."],
    ["Will the file open in other PDF readers?", "Yes, in all current ones, such as Adobe Reader, Chrome, Edge and Preview. Very old readers may not know AES-256."],
    ["How do I send the password?", "Not in the same email as the file. Tell it by phone, or in another app."],
    ["What makes a good password for a PDF?", "Length. Four or five unrelated words are easy to say on the phone and hard to guess. Password generator makes random ones."],
    ["Can I take the password off again?", "Yes, with Unlock PDF, as long as you know the password."],
    ["Can I protect several PDFs with the same password?", "Yes. Drop them together. The password that you type is used for all of them."],
  ],
  related: ["unlock-pdf", "redact-pdf", "sign-pdf", "pdf-details"],
} satisfies Guide;
