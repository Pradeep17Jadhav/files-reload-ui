import type { Guide } from "../guide";

export default {
  title: "Make image square without cropping, free",
  how: "How to make a picture square without cropping",
  steps: [
    "Drop one or more pictures on the page.",
    "Keep “Whole picture”, or press “Fill the shape” and drag to choose the part to show.",
    "Fill the sides with blur, a color or nothing, and press “Make square”.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Shapes", "Square and eight more, such as 4:5 and 9:16"],
    ["Output size", "As it is, or 400 to 4096 pixels"],
  ],
  questions: [
    ["How do I post a whole photo on Instagram without cropping?", "Keep “Whole picture” and blurred sides. Nothing of your photo is cut off."],
    ["Can I use this for a WhatsApp profile picture?", "Yes. Make it square here, and WhatsApp only cuts its round shape out of it. Leave some room around a face."],
    ["Can the sides be white or transparent?", "Yes. Choose “A color” for white or any other, or “Nothing” for clear sides, which need PNG or WebP."],
  ],
  related: ["crop-image", "add-border", "resize-image", "round-corners"],
} satisfies Guide;
