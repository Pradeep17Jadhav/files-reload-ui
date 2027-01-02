import type { Guide } from "../guide";

export default {
  title: "Hash generator MD5, SHA-256 and more, free",
  description: "Generate MD5, SHA-1, SHA-256 and SHA-512 hashes of a text or file, and compare checksums. Free online, and your file is never uploaded.",
  how: "How to make or check the hash of a file",
  steps: [
    "Type a text, or drop a file.",
    "Wait for the hashes. A large file takes some seconds.",
    "To check a download, paste the hash from its website.",
  ],
  facts: [
    ["Makes", "MD5, SHA-1, SHA-256, SHA-384 and SHA-512"],
    ["Files", "Any type. They are read in small pieces, so large ones work too"],
    ["Text", "Counted as UTF-8"],
  ],
  questions: [
    ["How do I check that a download is complete?", "Drop the file, and paste the hash that the website shows. The page says whether they are the same. This shows that nothing was lost or changed on the way. Use it for programs, disk images and other large downloads."],
    ["Which hash should I use?", "SHA-256, unless something else is asked for. MD5 and SHA-1 can be forged, so use them only to find damage. SHA-512 is just as safe and only longer. Take the one that the other side shows, since different kinds cannot be compared."],
    ["Can a hash be turned back into the file?", "No. It is a short fingerprint. The file cannot be made from it. For short texts such as a PIN, though, others can try all possibilities until the hash is the same. So a hash does not hide a simple secret."],
    ["Can I store passwords as such a hash?", "Better not. These are fast, which helps whoever wants to guess. Programs should use bcrypt or Argon2 for that. Each password also needs a random part of its own, called a salt. Ready libraries take care of that."],
    ["Why is my hash different from the one on the website?", "The file may be damaged, changed or another version. Download it again from the official page, and check that you compare the same kind of hash. In a text, one space or line break more is enough for another hash. Capital and small letters in the hash itself do not matter."],
    ["What is a checksum?", "Another word for such a hash. If one bit of the file changes, the whole checksum looks different. It is used to see whether two files are the same without comparing them byte by byte. Websites often show it beside a download."],
    ["Is my file uploaded to make the hash?", "No. It is read in your browser, piece by piece, so even private files are fine. Large files work too and take a little longer. Nothing of them is kept after you leave."],
  ],
  related: ["password-generator", "base64-encode-decode", "diff-checker", "jwt-decoder"],
} satisfies Guide;
