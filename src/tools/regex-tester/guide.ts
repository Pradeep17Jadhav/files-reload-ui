import type { Guide } from "../guide";

export default {
  title: "Regex tester for JavaScript, free",
  how: "How to test a regular expression",
  steps: [
    "Type the pattern and choose its options.",
    "Paste the text to search. Matches are marked as you type.",
    "Choose “Replace” to see what the text becomes.",
  ],
  facts: [
    ["Rules", "Those of JavaScript, in your browser"],
    ["Longest text", "1 million letters"],
    ["Shows", "Every match with its line and its groups"],
  ],
  questions: [
    ["Do the patterns work in Python or PHP too?", "Mostly. The common signs are the same, but some, such as named groups, are written in another way there."],
    ["What happens with a pattern that never ends?", "It is stopped after 2 seconds, and you get a message. The page does not freeze."],
    ["How do I use a group in the replacement?", "Write $1 for the first group, $2 for the second, and $& for the whole match."],
    ["Why is only one match found?", "“All matches” is turned off. Turn it on to go through the whole text."],
  ],
  related: ["json-formatter", "diff-checker", "jwt-decoder", "base64-encode-decode"],
} satisfies Guide;
