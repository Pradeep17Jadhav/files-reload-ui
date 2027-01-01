import type { Guide } from "../guide";

export default {
  title: "Join images side by side or in a column",
  how: "How to put two images side by side",
  steps: [
    "Drop two or more pictures on the page.",
    "Choose “Side by side” or “In a column”, and drag the files into order.",
    "Press “Join pictures” and download one picture.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more"],
    ["Saves", "One picture"],
    ["You can set", "Gap, alignment, round corners and the color between"],
  ],
  questions: [
    ["How do I join screenshots into one long picture?", "Choose “In a column” with a gap of 0. Crop the bars at the top and bottom first, so that they do not repeat."],
    ["What if the pictures have different sizes?", "“Line them up” gives all the same width or height. “Keep each size” leaves them as they are."],
    ["Is there a largest size?", "Very long results are made smaller, to about 80 megapixels, since many programs cannot open more."],
    ["Can I join more than two pictures?", "Yes. Drop as many as you need. They are put in one row or one column, in the order of the list."],
    ["How do I make a before and after picture?", "Drop both photos, choose “Side by side” and set a small gap. Use Photo editor after that to write on it."],
    ["Can I put the pictures in a grid?", "Not here, only in one row or one column. Collage maker has layouts with rows and columns."],
  ],
  related: ["collage-maker", "images-to-pdf", "split-image", "add-border"],
} satisfies Guide;
