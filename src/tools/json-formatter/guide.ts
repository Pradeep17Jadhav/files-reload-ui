import type { Guide } from "../guide";

export default {
  title: "JSON formatter and validator, free",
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
    ["How do I find the mistake in my JSON?", "The line and the letter where it stops being valid are shown, with the reason, such as a missing comma or an open bracket."],
    ["Does it change my numbers?", "No. Long numbers keep every digit, which many other formatters do not manage."],
    ["Can it sort the names?", "Yes. “Sort by name” puts the names in every object in order. Lists stay as they are."],
    ["Can it remove comments?", "No. JSON has no comments, so the first one is shown as a mistake. Delete it and go on."],
    ["How do I make JSON smaller?", "Choose “One line” as the spaces. All line breaks and spaces between the values go away, and the data stays the same."],
    ["Is my JSON sent to a server?", "No. It is checked and formatted in your browser, so keys and customer data stay with you."],
    ["Why are single quotation marks a mistake?", "JSON only allows straight double ones, around names and texts. JavaScript is less strict, which is why copied code often fails."],
  ],
  related: ["jwt-decoder", "base64-encode-decode", "diff-checker", "regex-tester"],
} satisfies Guide;
