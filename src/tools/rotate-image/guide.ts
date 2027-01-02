import type { Guide } from "../guide";

export default {
  title: "Rotate image flip or straighten, free",
  description: "Rotate images by 90 degrees, flip or mirror them, or straighten a crooked photo. Many pictures at once. Free, no sign-up, no image is uploaded.",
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
    ["How do I straighten a crooked photo?", "Move “Straighten” until the horizon is level. The corners become clear or get a color, and you can crop them away. Half a degree is often enough for a horizon or a building. A line in the picture that should be level helps your eye."],
    ["How do I mirror a selfie?", "Turn on “Flip sideways”. Text in the picture then reads the right way again. Front cameras on phones often show you mirrored while you take the photo. Flipping it again brings that view back."],
    ["Why is my photo sideways on some devices?", "The camera only wrote a note on how to turn it, and some programs ignore that. Turned here, the picture itself is the right way up. After that, it looks the same in Windows, in Word, on websites and in emails."],
    ["Can I turn many photos at once?", "Yes. Drop them together, and all get the same turn. This is useful after scanning or when a camera was held sideways. Do photos with different turns in groups."],
    ["Flip or rotate, what is the difference?", "Rotating turns the picture like a sheet of paper. Flipping shows it as in a mirror, so text reads backwards. “Flip upside down” mirrors a picture from top to bottom, for example for a reflection in water."],
    ["Does rotating lower the quality?", "Quarter turns and flips only move the pixels. A turn by a few degrees has to mix them, which makes the picture very slightly softer. A JPG is also saved once more. At full quality, nobody sees the difference. PNG pictures lose nothing at all when they are turned by 90 or 180 degrees."],
  ],
  related: ["crop-image", "resize-image", "rotate-pdf", "photo-editor"],
} satisfies Guide;
