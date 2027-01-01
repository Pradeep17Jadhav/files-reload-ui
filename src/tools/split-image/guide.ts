import type { Guide } from "../guide";

export default {
  title: "Split image into a grid for Instagram",
  how: "How to split an image into a grid",
  steps: [
    "Drop a picture on the page.",
    "Press a grid such as 3 × 3, or type the pieces across and down.",
    "Choose a shape for the pieces if you need one, and press the button to split.",
    "Download all pieces as a ZIP.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, one at a time"],
    ["Pieces", "Up to 20 across and 20 down"],
    ["Names", "Numbered from the top left, row by row"],
  ],
  questions: [
    ["In which order do I post a grid on Instagram?", "Start with the last piece and end with piece 1, since the newest post is shown first."],
    ["Can I split a wide photo for a carousel?", "Yes. Use 3 × 1, or as many pieces as you want slides, and choose 4:5 as the shape of each piece."],
    ["Is part of the picture lost?", "Only if you choose a shape for the pieces that does not fit the picture. With “Free”, every pixel is in one of the pieces."],
  ],
  related: ["join-images", "crop-image", "square-image", "resize-image"],
} satisfies Guide;
