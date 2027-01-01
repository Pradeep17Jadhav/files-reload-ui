import type { Guide } from "../guide";

export default {
  title: "Meme generator from your own picture",
  how: "How to make a meme",
  steps: [
    "Drop a picture on the page.",
    "Type the text at the top and at the bottom, and drag the boxes where you want them.",
    "Press “Create meme” and download it.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, one at a time"],
    ["Text", "Bold white capitals with a black outline, or your own style"],
    ["Saves", "The format of your picture, or another"],
  ],
  questions: [
    ["Is there a watermark on the meme?", "No. The picture has only what you typed."],
    ["Are there templates?", "No. You bring your own picture, so please check that you may use it."],
    ["Can I use other letters, such as Hindi?", "Yes. Type in any language that your device can show."],
    ["Can I move the text anywhere?", "Yes. Drag a box to any place on the picture, and change its size, color and outline."],
    ["Which size is best for a meme?", "Use a picture at least 800 pixels wide, so that the letters stay sharp after an app makes it smaller."],
    ["Does the text have to be in capitals?", "No. Capitals are only the usual look of a meme. You can choose your own style."],
  ],
  related: ["photo-editor", "images-to-gif", "crop-image", "compress-image"],
} satisfies Guide;
