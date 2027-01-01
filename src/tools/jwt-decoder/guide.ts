import type { Guide } from "../guide";

export default {
  title: "JWT decoder read a token safely, free",
  how: "How to decode a JWT",
  steps: [
    "Paste the token. “Bearer” in front of it does no harm.",
    "Read its header and its payload.",
    "Look at the times to see whether it has expired.",
  ],
  facts: [
    ["Reads", "JSON Web Tokens with three parts, and the header of encrypted ones"],
    ["Shows", "Header, payload, and when it was issued, begins and expires"],
    ["Signature", "Not checked"],
  ],
  questions: [
    ["Is it safe to paste a token here?", "The token is read in your browser, and is not sent or saved. Still, treat a token that works like a password."],
    ["Does it check the signature?", "No. That needs the key of whoever issued it. So a token that can be read here is not proof of anything."],
    ["Why can I read a token without a key?", "The parts of a usual JWT are only written in Base64, not encrypted. The signature protects it from changes, not from readers."],
    ["Why is only the header shown?", "Then the token is encrypted. Its content can only be opened with the right key."],
  ],
  related: ["base64-encode-decode", "json-formatter", "hash-generator", "regex-tester"],
} satisfies Guide;
