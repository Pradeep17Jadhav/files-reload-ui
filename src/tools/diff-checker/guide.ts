import type { Guide } from "../guide";

export default {
  title: "Diff checker compare text and code, free",
  how: "How to compare two texts or code files",
  steps: [
    "Paste the older text on the left and the newer one on the right, or drop a file on each side.",
    "Press “Compare”.",
    "Go from change to change, side by side or in one column.",
  ],
  facts: [
    ["Takes", "Text, code and any text file"],
    ["Largest text", "5 million letters or 200,000 lines for each side"],
    ["Shows", "Removed and added lines, and the changed words in them"],
  ],
  questions: [
    ["Is my code sent to a server?", "No. It is compared in your browser and not stored. That makes it safe for private code."],
    ["Can it ignore spaces?", "Yes. Turn on “Ignore spaces”, and lines that differ only in spaces are not marked."],
    ["Which languages get colors?", "The common ones, such as JavaScript, Python, Java, SQL, HTML, CSS and JSON. The language is guessed, and you can choose another."],
    ["Can I compare two PDFs or Word files?", "For PDFs, use Compare PDF. From Word, copy the text and paste it here."],
    ["Can I see only what changed?", "Yes. Turn on “Only changes”. Lines that are the same are folded away, and can be opened again."],
    ["Why are all lines marked as changed?", "The two sides probably differ in every line by spaces or tabs. Turn on “Ignore spaces” to see the real changes."],
    ["Can I compare two JSON files?", "Yes. Bring both into the same form with JSON formatter first, with “Sort by name” on. Then only real differences are left."],
  ],
  related: ["compare-pdf", "json-formatter", "regex-tester", "hash-generator"],
} satisfies Guide;
