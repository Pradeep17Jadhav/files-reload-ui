import type { Guide } from "../guide";

export default {
  title: "Protect PDF with a password, free",
  description: "Protect a PDF with a password and strong AES-256 encryption. Lock one or many PDF files at once. Free, no sign-up, and the file is never uploaded.",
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
    ["What if I forget the password?", "Nobody can open the file without it, and we cannot recover it. Write it down, and keep your original file. This is what makes the protection strong. A password manager is a good place for it."],
    ["Do you see my password?", "No. It is used on your device to lock the file, and it is never sent or saved. This is the difference to websites where you send both the file and its password to a server."],
    ["Will the file open in other PDF readers?", "Yes, in all current ones, such as Adobe Reader, Chrome, Edge and Preview. Very old readers may not know AES-256. The reader asks for the password, and then the file looks as before. The small PDF viewer that is built into some Windows programs cannot open it, so use a browser or Adobe Reader there."],
    ["How do I send the password?", "Not in the same email as the file. Tell it by phone, or in another app. Anyone who gets hold of the email would otherwise have both. Agree on a password once if you send files to the same person often."],
    ["What makes a good password for a PDF?", "Length. Four or five unrelated words are easy to say on the phone and hard to guess. Password generator makes random ones. Avoid names, birthdays and words such as “password123”. They are the first that programs try when they guess."],
    ["Can I take the password off again?", "Yes, with Unlock PDF, as long as you know the password. You then get a copy that opens for everybody, and the locked file stays as it is."],
    ["Can I protect several PDFs with the same password?", "Yes. Drop them together. The password that you type is used for all of them. Use one password for each person or group, and not one for everything."],
  ],
  related: ["unlock-pdf", "redact-pdf", "sign-pdf", "pdf-details"],
} satisfies Guide;
