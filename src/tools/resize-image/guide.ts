import type { Guide } from "../guide";

export default {
  title: "Resize image in pixels or percent, free",
  description: "Resize images in pixels, percent or common sizes such as Full HD and Instagram. Many photos at once. Free, no sign-up, no image is uploaded.",
  how: "How to resize an image",
  steps: [
    "Drop one or more pictures on the page.",
    "Type a width or height, choose a percent, or pick a common size such as Full HD.",
    "Press “Resize” and download the pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Resize by", "Pixels, percent from 1% to 200%, or common sizes"],
    ["Common sizes", "4K, Full HD, HD, Instagram, YouTube thumbnail, LinkedIn and more"],
  ],
  questions: [
    ["How do I resize without stretching the picture?", "Leave “Keep the proportions” on. Type only the width, and the height follows by itself. With a width of 1200 pixels, a photo of 4000 × 3000 becomes 1200 × 900. Turn it off only if you want to squeeze or stretch the picture."],
    ["Can I make a small picture larger?", "Yes, with “Allow making small pictures larger”. It gets more pixels but no new detail, so it looks softer. Up to about one and a half times the size, most photos still look fine. For printing, it is better to look for the original."],
    ["How do I resize many photos at once?", "Drop them together and set one size. Each photo keeps its own shape inside it. Upright photos and wide ones can be mixed. Nothing is cut off, unless you choose to fill the size."],
    ["How do I get a certain size in KB?", "That is the size of the file, not of the picture. Use Compress image and choose “To a file size”. Fewer pixels also make the file smaller. So for a strict limit, resize the photo first and compress it after that."],
    ["Which size do I need for a website?", "A width of 1200 to 1920 pixels is enough for most pages. Larger pictures only make the page slower. For a small picture beside a text, 600 to 800 pixels are enough. Save photos for the web as WebP or JPG."],
    ["How do I make a picture half as large?", "Resize by percent and choose 50%. Width and height are halved, so a quarter of the pixels is left. The file is often about a quarter as large after that. This is the fastest way to make phone photos fit for email."],
    ["What happens if the new shape is different from my picture?", "You choose: fit it inside, fill the size and cut the rest, add clear sides, or stretch it. Clear sides need PNG or WebP. In a JPG, they get a color."],
  ],
  related: ["compress-image", "crop-image", "image-sizes", "square-image"],
} satisfies Guide;
