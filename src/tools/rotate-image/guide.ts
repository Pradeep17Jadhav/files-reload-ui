import type { Guide } from "../guide";

export default {
  title: "Rotate image flip or straighten, free",
  how: "How to rotate or flip a picture",
  steps: [
    "Drop one or more pictures on the page.",
    "Turn left or right, flip, or move the slider to straighten.",
    "Press “Rotate” and download the pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Turns", "Quarter turns, and up to 45° to each side in half degrees"],
    ["Flips", "Sideways and upside down"],
  ],
  questions: [
    ["How do I straighten a crooked photo?", "Move “Straighten” until the horizon is level. The corners become clear or get a color, and you can crop them away."],
    ["How do I mirror a selfie?", "Turn on “Flip sideways”. Text in the picture then reads the right way again."],
    ["Why is my photo sideways on some devices?", "The camera only wrote a note on how to turn it, and some programs ignore that. Turned here, the picture itself is the right way up."],
    ["Can I turn many photos at once?", "Yes. Drop them together, and all get the same turn."],
    ["Flip or rotate, what is the difference?", "Rotating turns the picture like a sheet of paper. Flipping shows it as in a mirror, so text reads backwards."],
    ["Does rotating lower the quality?", "Quarter turns and flips only move the pixels. A turn by a few degrees has to mix them, which makes the picture very slightly softer. A JPG is also saved once more."],
  ],
  related: ["crop-image", "resize-image", "rotate-pdf", "photo-editor"],
} satisfies Guide;
