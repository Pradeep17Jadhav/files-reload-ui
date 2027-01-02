import type { Guide } from "../guide";

export default {
  title: "Collage maker free, no upload",
  description: "Make a photo collage online from 2 to 16 pictures. Choose a layout and a size for Instagram or print. Free, no sign-up, no watermark, no upload.",
  how: "How to make a photo collage",
  steps: [
    "Drop 2 to 16 photos on the page.",
    "Press a layout, and choose a shape such as square or 9:16.",
    "Drag photos to move them in their place or to swap two.",
    "Press “Save collage” and download it.",
  ],
  facts: [
    ["Photos", "2 to 16"],
    ["Shapes", "1:1, 4:5, 9:16, 16:9 and more"],
    ["Longest side", "1080, 2048 or 4096 pixels"],
  ],
  questions: [
    ["How do I choose which part of a photo shows?", "Drag the photo inside its place, and change “Zoom of this picture” or pinch to come closer. Faces should not touch the edge of a place. If a photo does not fit at all, swap it with one from a place of another shape."],
    ["Is there a watermark on my collage?", "No. You get only your photos and the gaps you chose. You can post it, print it or use it for your shop. There is also no sign-up before the download."],
    ["Which shape fits an Instagram story?", "9:16. For a post, use 1:1 or 4:5. A wide collage of 16:9 fits a screen or a YouTube thumbnail, and 1:1 works in nearly every app."],
    ["Can I print the collage?", "Yes. Choose 4096 pixels as the longest side. This is enough for a sharp print of about 35 cm. That is about the width of an A3 sheet. For a photo print of 10 × 15 cm, 2048 pixels are enough."],
    ["Can I change the layout after I moved my photos?", "Yes. Press another layout at any time, and then check which part of each photo shows. Layouts with one large place are good for a main photo with small ones around it."],
    ["How do I make a collage without gaps?", "Set the gap to 0. The photos then touch each other. A narrow gap of 1 or 2% in white separates photos with similar colors better."],
  ],
  related: ["join-images", "square-image", "add-border", "images-to-gif"],
} satisfies Guide;
