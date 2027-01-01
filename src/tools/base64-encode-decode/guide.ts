import type { Guide } from "../guide";

export default {
  title: "Base64 encode and decode text and files",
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
    ["Does Base64 protect my data?", "No. Anybody can decode it. It only makes data fit into places that take nothing but text."],
    ["Why is the result longer than the file?", "Three bytes become four letters, so Base64 is about a third longer."],
    ["Can I turn Base64 back into a picture?", "Yes. Decode it. A picture is shown, and you can download it as a file."],
    ["What is the kind for web addresses?", "It uses - and _ in place of + and /, which have a meaning of their own in an address. Tokens use it too."],
    ["How do I put a picture straight into HTML or CSS?", "Drop the picture and turn on “As a data address, for HTML and CSS”. Use the result as the address of the picture. This is best for small icons."],
    ["What are the = signs at the end?", "They fill the last group up to four letters. They are part of Base64, so copy them too."],
    ["Are my files uploaded to be encoded?", "No. Text and files are encoded and decoded in your browser."],
  ],
  related: ["json-formatter", "jwt-decoder", "hash-generator", "convert-image"],
} satisfies Guide;
