import type { Guide } from "../guide";

export default {
  title: "Regex tester for JavaScript, free",
  description: "Test regular expressions online with live matches, groups, flags and replace. JavaScript regex tester, free, and your text is never uploaded.",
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
    ["Do the patterns work in Python or PHP too?", "Mostly. The common signs are the same, but some, such as named groups, are written in another way there. In Python, a named group is (?P<name>…), and in JavaScript it is (?<name>…). Test the pattern once more in the language where you will use it."],
    ["What happens with a pattern that never ends?", "It is stopped after 2 seconds, and you get a message. The page does not freeze. The usual reason is a repeat inside of a repeat, such as (a+)+. Write it in a simpler way, since it could also bring down a server."],
    ["How do I use a group in the replacement?", "Write $1 for the first group, $2 for the second, and $& for the whole match. With “(\\w+) (\\w+)” and “$2 $1”, two words change places. Named groups are written as $<name>."],
    ["Why is only one match found?", "“All matches” is turned off. Turn it on to go through the whole text. In code, this is the letter g behind the pattern. Without it, JavaScript stops after the first match too."],
    ["How do I find text in capital and small letters alike?", "Turn on “Ignore case”. The pattern then finds Word, word and WORD. This is the flag i. To find a whole word only, put \\b before and behind it."],
    ["What does “^ and $ per line” change?", "Without it, ^ and $ stand for the start and end of the whole text. With it, they fit every single line. This is the flag m, which is handy for logs and lists. With it, ^- finds every line that begins with a dash."],
    ["Can I replace text in a whole file?", "Yes. Drop the file, choose “Replace”, type what should come instead, and save the new text. This is good for cleaning up lists, changing the form of dates, or removing empty lines. Look at the matches before you replace them."],
  ],
  related: ["json-formatter", "diff-checker", "jwt-decoder", "base64-encode-decode"],
} satisfies Guide;
