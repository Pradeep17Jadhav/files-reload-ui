import type { Guide } from "../guide";

export default {
  title: "Photo enhancer free, no upload",
  how: "How to improve photo quality",
  steps: [
    "Drop one or more photos on the page. Each one is looked at by itself.",
    "Compare before and after, and change the strength if it is too much.",
    "Move single sliders if you like, press “Enhance” and download the photos.",
  ],
  facts: [
    ["Opens", "JPG, PNG, HEIC, WebP, camera RAW and more, several at once"],
    ["Improves", "Light, contrast and color"],
    ["Sliders", "14, such as shadows, highlights, warmth, clarity and less noise"],
  ],
  questions: [
    ["Can it fix a dark photo?", "Yes, in most cases. It brings up the shadows and the contrast. A photo that is nearly black has too little in it to save."],
    ["Does it make a blurred photo sharp?", "No. It can sharpen edges a little, but it does not invent detail that the camera did not catch."],
    ["Is every photo treated the same?", "No. Each one gets what it needs, so a dark and a pale photo are changed in different ways."],
  ],
  related: ["photo-editor", "compress-image", "crop-image", "resize-image"],
} satisfies Guide;
