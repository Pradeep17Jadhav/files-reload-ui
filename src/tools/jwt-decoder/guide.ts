import type { Guide } from "../guide";

export default {
  title: "JWT decoder read a token safely, free",
  description: "Decode JWT tokens online and read the header, payload, claims and expiry time. Free JWT decoder that runs in your browser, no token is sent.",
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
    ["Is it safe to paste a token here?", "The token is read in your browser, and is not sent or saved. Still, treat a token that works like a password. Whoever has a valid token can often act as you until it expires. So do not put one in a chat, a ticket or a screenshot."],
    ["Does it check the signature?", "No. That needs the key of whoever issued it. So a token that can be read here is not proof of anything. On a server, always check it with a tested library for your language, and say which method you expect, such as RS256 or HS256."],
    ["Why can I read a token without a key?", "The parts of a usual JWT are only written in Base64, not encrypted. The signature protects it from changes, not from readers. So never put passwords or other secrets into the payload. Anyone who gets hold of the token can read them."],
    ["Why is only the header shown?", "Then the token is encrypted. Its content can only be opened with the right key. Such tokens have five parts and not three, and are called JWE. They are used when even the browser must not see the content."],
    ["How do I see whether a token has expired?", "Look at “Expires”. The time in the token is shown as a date, with a note when it has passed. If a login fails although the token looks fine, compare the clocks of both computers. A few minutes of difference are enough."],
    ["What do iat, nbf and exp mean?", "They are times: when the token was issued, from when it is valid, and until when. Other common ones are “sub” for the user, “iss” for who issued it, and “aud” for whom it is meant. Their numbers are seconds since 1 January 1970."],
    ["What does it mean when a token is not signed?", "Its header says “none” as the method. Anyone could have written or changed it, so a server must never trust it. Attackers have used this to get into systems that did not look closely. Good libraries refuse such tokens by default."],
  ],
  related: ["base64-encode-decode", "json-formatter", "hash-generator", "regex-tester"],
} satisfies Guide;
