import type { Guide } from "../guide";

export default {
  title: "Crop image free, circle or passport size",
  description: "Crop images online to a circle, a square, 16:9, exact pixels or passport photo size. Free, no sign-up, no watermark, and no photo is uploaded.",
  how: "How to crop an image",
  steps: [
    "Drop a picture on the page.",
    "Drag the corners, or choose a shape such as 1:1, 16:9 or a circle.",
    "Press “Crop” and download the part you chose.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, one at a time"],
    ["Shapes", "Free, original, nine fixed shapes and a circle"],
    ["Ready sizes", "US visa, Indian and UK passport photo, Instagram, YouTube and LinkedIn"],
  ],
  questions: [
    ["How do I crop a picture to a circle?", "Choose “Circle”. What is outside becomes clear, so save it as PNG or WebP. A round profile picture or logo then fits on any background. If you need a JPG, the corners get a color instead."],
    ["Can I make a passport or visa photo?", "You can crop to the right number of pixels. Offices also have rules for the background and the size of the head, so read their current rules first. Use a plain, light wall behind you and look straight into the camera. Some offices do not accept edited photos, and cropping is usually fine."],
    ["How do I crop to exact pixels?", "Type the width, height and position below the shapes. You can also move the frame with the arrow keys for the last few pixels. The size of the part is shown while you drag."],
    ["Can I save the crop in several sizes?", "Yes. Turn on “Save in several sizes” and choose them. You get one file for each size. This is handy for an icon, a small preview and a large picture of the same part."],
    ["Does cropping lower the quality?", "The part that you keep is not made smaller or larger. A JPG is saved once more, which you hardly see, and PNG loses nothing. If you need a small file as well, lower the quality or use Compress image after that."],
    ["How do I crop a picture to 16:9 or 4:5?", "Press that shape. The frame then keeps it while you move and resize it. 16:9 is for YouTube and presentations, 4:5 for posts on Instagram, and 9:16 for stories and reels."],
    ["Can I get the cut off part back?", "Not from the new picture. Your original is not changed, so you can always crop it again. Keep the original if you may need another part of the photo later."],
  ],
  related: ["resize-image", "square-image", "round-corners", "rotate-image"],
} satisfies Guide;
