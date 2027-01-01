import type { Guide } from "../guide";

export default {
  title: "Hash generator MD5, SHA-256 and more, free",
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
    ["How do I check that a download is complete?", "Drop the file, and paste the hash that the website shows. The page says whether they are the same."],
    ["Which hash should I use?", "SHA-256, unless something else is asked for. MD5 and SHA-1 can be forged, so use them only to find damage."],
    ["Can a hash be turned back into the file?", "No. It is a short fingerprint. The file cannot be made from it."],
    ["Can I store passwords as such a hash?", "Better not. These are fast, which helps whoever wants to guess. Programs should use bcrypt or Argon2 for that."],
    ["Why is my hash different from the one on the website?", "The file may be damaged, changed or another version. Download it again from the official page, and check that you compare the same kind of hash."],
    ["What is a checksum?", "Another word for such a hash. If one bit of the file changes, the whole checksum looks different."],
    ["Is my file uploaded to make the hash?", "No. It is read in your browser, piece by piece, so even private files are fine."],
  ],
  related: ["password-generator", "base64-encode-decode", "diff-checker", "jwt-decoder"],
} satisfies Guide;
