import type { Guide } from "../guide";

export default {
  title: "Join images side by side or in a column",
  description: "Join two or more images side by side or in one long column. Combine photos and screenshots into one picture. Free, no sign-up, nothing is uploaded.",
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
    ["How do I join screenshots into one long picture?", "Choose “In a column” with a gap of 0. Crop the bars at the top and bottom first, so that they do not repeat. This is good for a chat, a recipe or a long web page. Set the order first, since the top one is the first in the list."],
    ["What if the pictures have different sizes?", "“Line them up” gives all the same width or height. “Keep each size” leaves them as they are. With the first, no steps are left at the edges, which looks better in most cases."],
    ["Is there a largest size?", "Very long results are made smaller, to about 80 megapixels, since many programs cannot open more. For a few photos or screenshots, you will not notice this limit. Long rows are also easier to open when you save them as JPG."],
    ["Can I join more than two pictures?", "Yes. Drop as many as you need. They are put in one row or one column, in the order of the list. A panorama from overlapping photos is something else, since those have to be blended. Here they are put edge to edge."],
    ["How do I make a before and after picture?", "Drop both photos, choose “Side by side” and set a small gap. Use Photo editor after that to write on it. Take both photos from the same place and in the same light, so that only the change stands out."],
    ["Can I put the pictures in a grid?", "Not here, only in one row or one column. Collage maker has layouts with rows and columns. You can also build a grid in two steps: join the rows first, and then put the rows in a column."],
  ],
  related: ["collage-maker", "images-to-pdf", "split-image", "add-border"],
} satisfies Guide;
