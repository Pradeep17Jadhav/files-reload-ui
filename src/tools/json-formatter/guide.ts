import type { Guide } from "../guide";

export default {
  title: "JSON formatter and validator, free",
  description: "Format, validate and minify JSON online. Shows the exact line of a mistake and keeps long numbers. Free JSON formatter, and nothing is uploaded.",
  how: "How to format and check JSON",
  steps: [
    "Paste your JSON, or drop a file.",
    "Choose the spaces: 2, 4, tabs, or everything on one line.",
    "Copy the result or download it.",
  ],
  facts: [
    ["Takes", "JSON as text or as a file, up to 5 million letters"],
    ["Spaces", "2 spaces, 4 spaces, tabs, or one line"],
    ["Saves", "A .json file"],
  ],
  questions: [
    ["How do I find the mistake in my JSON?", "The line and the letter where it stops being valid are shown, with the reason, such as a missing comma or an open bracket. Fix the first mistake and look again, since one missing comma can make everything after it look wrong. The most common ones are a comma too many at the end and a quotation mark that is missing."],
    ["Does it change my numbers?", "No. Long numbers keep every digit, which many other formatters do not manage. JavaScript can only hold about 16 digits exactly, so an ID with 19 digits often ends in zeros elsewhere. Here it stays as you pasted it."],
    ["Can it sort the names?", "Yes. “Sort by name” puts the names in every object in order. Lists stay as they are. This makes two files easy to compare, and a name in a long object easy to find."],
    ["Can it remove comments?", "No. JSON has no comments, so the first one is shown as a mistake. Delete it and go on. Files such as tsconfig.json allow comments, but they are a dialect of JSON. An API or a database will refuse them."],
    ["How do I make JSON smaller?", "Choose “One line” as the spaces. All line breaks and spaces between the values go away, and the data stays the same. This is called minifying, and is used for data that is sent over a network. For reading, 2 spaces are the most common choice."],
    ["Is my JSON sent to a server?", "No. It is checked and formatted in your browser, so keys and customer data stay with you. That is important for answers of an API, which often have tokens, email addresses or prices in them."],
    ["Why are single quotation marks a mistake?", "JSON only allows straight double ones, around names and texts. JavaScript is less strict, which is why copied code often fails. Replace each ' around a name or a text with \". Curly quotation marks from Word or a chat cause the same mistake."],
  ],
  related: ["jwt-decoder", "base64-encode-decode", "diff-checker", "regex-tester"],
} satisfies Guide;
