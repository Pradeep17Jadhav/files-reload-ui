import type { Guide } from "../guide";

export default {
  title: "Diff checker compare text and code, free",
  description: "Compare two texts or code files online and see every added, removed and changed word, side by side. Free diff checker, and nothing is uploaded.",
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
    ["Is my code sent to a server?", "No. It is compared in your browser and not stored. That makes it safe for private code. You can use it for passwords in settings files, contracts or texts of customers. When you close the tab, both sides are gone."],
    ["Can it ignore spaces?", "Yes. Turn on “Ignore spaces”, and lines that differ only in spaces are not marked. This is useful after a program has indented the code anew. In Python, spaces have a meaning, so look at them there too."],
    ["Which languages get colors?", "The common ones, such as JavaScript, Python, Java, SQL, HTML, CSS and JSON. The language is guessed, and you can choose another. The colors only help with reading and do not change what is compared. Very long texts are shown without them."],
    ["Can I compare two PDFs or Word files?", "For PDFs, use Compare PDF. From Word, copy the text and paste it here. Only the words are compared this way, and not the layout, the pictures or the fonts."],
    ["Can I see only what changed?", "Yes. Turn on “Only changes”. Lines that are the same are folded away, and can be opened again. This is good for long files with a few small changes. The buttons for the next and the previous change take you from one to the other."],
    ["Why are all lines marked as changed?", "The two sides probably differ in every line by spaces or tabs. Turn on “Ignore spaces” to see the real changes. Another reason can be the end of each line, which is different on Windows and on Linux or Mac. The page tells you if that is so."],
    ["Can I compare two JSON files?", "Yes. Bring both into the same form with JSON formatter first, with “Sort by name” on. Then only real differences are left. The order of names has no meaning in JSON, but a diff would show each moved line as a change."],
  ],
  related: ["compare-pdf", "json-formatter", "regex-tester", "hash-generator"],
} satisfies Guide;
