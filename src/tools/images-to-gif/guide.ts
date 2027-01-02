import type { Guide } from "../guide";

export default {
  title: "Images to GIF animated GIF maker, free",
  description: "Make an animated GIF from JPG, PNG or HEIC pictures. Set the order, speed and size, and check it first. Free, no sign-up, no watermark, no upload.",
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
    ["Why is my GIF so large?", "GIF is an old format and grows with every picture. Use fewer pictures, or a longest side of 480 pixels. Halving the width and height makes the file about four times smaller. Pictures with plain areas also give smaller GIFs than busy photos."],
    ["Can it play forward and then back?", "Yes. Choose “Forward and back” as the order. This looks smooth for short movements. It doubles the number of frames without new photos, so keep an eye on the size of the file."],
    ["Can I make a GIF from a video?", "Not here. This tool takes pictures. Save some frames of the video as pictures first. Ten frames for each second of video look smooth enough. A program such as VLC can save them as pictures."],
    ["Why do the colors look a little different?", "A GIF can only have 256 colors in a picture. Drawings look fine, and photos lose some fine shades. This is a limit of the format, and every GIF maker has it. Photos with a few strong colors work better than soft sunsets."],
    ["How long should each picture be shown?", "0.1 seconds or less looks like a movement. For a slide show with photos, take 1 to 3 seconds. Four to eight pictures with 0.2 seconds each make a lively GIF of a product or a dance step."],
    ["Can the GIF play only once?", "Yes. Turn off “Play again and again”. It then stops at the end. In chats and posts, GIFs are usually expected to repeat. A single run suits a short explanation."],
    ["What happens to pictures of different shapes?", "Choose “Show all of it” to see each picture whole, or “Fill the frame” to cut what does not fit. The free room gets a color when you show all of a picture. To avoid both, crop all photos to the same shape first."],
  ],
  related: ["collage-maker", "resize-image", "compress-image", "meme-generator"],
} satisfies Guide;
