import type { Guide } from "../guide";

export default {
  title: "Resize image in pixels or percent, free",
  how: "How to resize an image",
  steps: [
    "Drop one or more pictures on the page.",
    "Type a width or height, choose a percent, or pick a common size such as Full HD.",
    "Press “Resize” and download the pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Resize by", "Pixels, percent from 1% to 200%, or common sizes"],
    ["Common sizes", "4K, Full HD, HD, Instagram, YouTube thumbnail, LinkedIn and more"],
  ],
  questions: [
    ["How do I resize without stretching the picture?", "Leave “Keep the proportions” on. Type only the width, and the height follows by itself."],
    ["Can I make a small picture larger?", "Yes, with “Allow making small pictures larger”. It gets more pixels but no new detail, so it looks softer."],
    ["How do I resize many photos at once?", "Drop them together and set one size. Each photo keeps its own shape inside it."],
    ["How do I get a certain size in KB?", "That is the size of the file, not of the picture. Use Compress image and choose “To a file size”."],
  ],
  related: ["compress-image", "crop-image", "image-sizes", "square-image"],
} satisfies Guide;
