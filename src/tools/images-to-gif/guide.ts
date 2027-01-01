import type { Guide } from "../guide";

export default {
  title: "Images to GIF animated GIF maker, free",
  how: "How to make a GIF from pictures",
  steps: [
    "Drop two or more pictures on the page.",
    "Drag them into order, and set the seconds for each picture.",
    "Check the animation, press “Create GIF” and download it.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more"],
    ["Time for each picture", "0.05 to 5 seconds"],
    ["Longest side", "320 to 1080 pixels"],
  ],
  questions: [
    ["Why is my GIF so large?", "GIF is an old format and grows with every picture. Use fewer pictures, or a longest side of 480 pixels."],
    ["Can it play forward and then back?", "Yes. Choose “Forward and back” as the order. This looks smooth for short movements."],
    ["Can I make a GIF from a video?", "Not here. This tool takes pictures. Save some frames of the video as pictures first."],
    ["Why do the colors look a little different?", "A GIF can only have 256 colors in a picture. Drawings look fine, and photos lose some fine shades."],
    ["How long should each picture be shown?", "0.1 seconds or less looks like a movement. For a slide show with photos, take 1 to 3 seconds."],
    ["Can the GIF play only once?", "Yes. Turn off “Play again and again”. It then stops at the end."],
    ["What happens to pictures of different shapes?", "Choose “Show all of it” to see each picture whole, or “Fill the frame” to cut what does not fit."],
  ],
  related: ["collage-maker", "resize-image", "compress-image", "meme-generator"],
} satisfies Guide;
