import type { Guide } from "../guide";

export default {
  title: "Base64 encode and decode text and files",
  description: "Encode text and files to Base64, or decode Base64 to text, images and files. Supports URL-safe Base64 and data URIs. Free, nothing is uploaded.",
  how: "How to encode or decode Base64",
  steps: [
    "Choose “Encode” or “Decode”.",
    "Type or paste the text. To encode a file, drop it on the page.",
    "Copy the result, or download it.",
  ],
  facts: [
    ["Encodes", "Text, and files of up to 100 MB"],
    ["Decodes", "Usual Base64, the kind for web addresses, and data addresses"],
    ["Text", "UTF-8, so every language and emoji work"],
  ],
  questions: [
    ["Does Base64 protect my data?", "No. Anybody can decode it. It only makes data fit into places that take nothing but text. Use real encryption for secrets, for example a PDF with a password. Base64 in a settings file is as open as plain text."],
    ["Why is the result longer than the file?", "Three bytes become four letters, so Base64 is about a third longer. A picture of 30 KB then needs about 40 KB. So for large files, a normal link or attachment is better."],
    ["Can I turn Base64 back into a picture?", "Yes. Decode it. A picture is shown, and you can download it as a file. This is useful for the answer of an API, or for a picture in an email or a style sheet. The type of the file is recognized by its first bytes."],
    ["What is the kind for web addresses?", "It uses - and _ in place of + and /, which have a meaning of their own in an address. Tokens use it too. It is also called Base64URL, and is used in JWTs and in links. When decoding, both kinds are understood."],
    ["How do I put a picture straight into HTML or CSS?", "Drop the picture and turn on “As a data address, for HTML and CSS”. Use the result as the address of the picture. This is best for small icons. The browser then needs no extra request for it. Above about 10 KB, a file of its own is better, since it can be kept for the next page."],
    ["What are the = signs at the end?", "They fill the last group up to four letters. They are part of Base64, so copy them too. There are none, one or two of them, depending on the length. In the kind for web addresses, they are often left out."],
    ["Are my files uploaded to be encoded?", "No. Text and files are encoded and decoded in your browser. So you can also decode an attachment or a certificate that is not meant for others."],
  ],
  related: ["json-formatter", "jwt-decoder", "hash-generator", "convert-image"],
} satisfies Guide;
