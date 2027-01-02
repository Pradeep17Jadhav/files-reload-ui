import type { Guide } from "../guide";

export default {
  title: "Meme generator from your own picture",
  description: "Make a meme from your own picture: top and bottom text in the classic style or your own. Free, no sign-up, no watermark, and nothing is uploaded.",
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
    ["Is there a watermark on the meme?", "No. The picture has only what you typed. There is also no account and no waiting. You can share it in any app as soon as it is saved."],
    ["Are there templates?", "No. You bring your own picture, so please check that you may use it. Screenshots, pets and your own photos work best. For a well-known meme picture, search for its name and save the empty one."],
    ["Can I use other letters, such as Hindi?", "Yes. Type in any language that your device can show. Emoji work too. They look the way your phone or computer draws them."],
    ["Can I move the text anywhere?", "Yes. Drag a box to any place on the picture, and change its size, color and outline. You can add more boxes, for example to give every person in a picture a name."],
    ["Which size is best for a meme?", "Use a picture at least 800 pixels wide, so that the letters stay sharp after an app makes it smaller. Short lines with few words are the easiest to read on a phone. JPG is fine for photos, and PNG for drawings."],
    ["Does the text have to be in capitals?", "No. Capitals are only the usual look of a meme. You can choose your own style. The thick white letters with a black outline can be read on any picture, which is why they became the standard."],
  ],
  related: ["photo-editor", "images-to-gif", "crop-image", "compress-image"],
} satisfies Guide;
