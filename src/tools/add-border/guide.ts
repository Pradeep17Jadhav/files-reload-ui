import type { Guide } from "../guide";

export default {
  title: "Add border to image free, no upload",
  how: "How to add a border to a picture",
  steps: [
    "Drop one or more pictures on the page.",
    "Press a style, such as “Thin” or “Instant photo”, and change its width and color.",
    "Press “Add border” and download the pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Styles", "Thin, wide, black, instant photo and soft card"],
    ["Filled with", "A color, a blurred copy of the picture, or nothing"],
  ],
  questions: [
    ["How do I make a Polaroid style photo?", "Press “Instant photo”. It gives a white frame with more room below. Write in that room with Photo editor."],
    ["Does the border cover the edge of my photo?", "No. The border is added around it, so the picture gets larger and nothing is hidden."],
    ["Can I give many photos the same border?", "Yes. Drop them together. The width follows the size of each photo, so that all look alike."],
  ],
  related: ["square-image", "round-corners", "join-images", "collage-maker"],
} satisfies Guide;
