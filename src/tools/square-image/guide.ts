import type { Guide } from "../guide";

export default {
  title: "Make image square without cropping, free",
  description: "Make any photo square without cropping it. Add blurred, white or transparent sides for Instagram or WhatsApp. Free, no sign-up, no upload.",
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
    ["How do I post a whole photo on Instagram without cropping?", "Keep “Whole picture” and blurred sides. Nothing of your photo is cut off. Instagram cuts photos that are too tall or too wide. With sides, the whole photo is shown, also in a post with several pictures."],
    ["Can I use this for a WhatsApp profile picture?", "Yes. Make it square here, and WhatsApp only cuts its round shape out of it. Leave some room around a face. The same works for Facebook, LinkedIn and Teams. Put the face in the middle, since corners are always cut off there."],
    ["Can the sides be white or transparent?", "Yes. Choose “A color” for white or any other, or “Nothing” for clear sides, which need PNG or WebP. White sides are what most online shops want for photos of products. Clear sides fit on any background."],
    ["What size should a square picture have for Instagram?", "1080 × 1080 pixels. Choose it as the output size, or leave the size as it is when your photo is larger. For a shop or a print, 2048 pixels are a good size. A small photo does not get sharper by making it larger."],
    ["Can I make many photos square at once?", "Yes. Drop them together. With blurred sides, each photo gets sides made of its own colors. All get the same shape and size, which makes a calm grid for a profile or a shop."],
    ["Can I make a vertical story out of a wide photo?", "Yes. Choose 9:16 and keep “Whole picture”. The room above and below is filled with a blurred copy of the photo. The same works for reels, shorts and a WhatsApp status. Add your text in the free room with Photo editor."],
  ],
  related: ["crop-image", "add-border", "resize-image", "round-corners"],
} satisfies Guide;
