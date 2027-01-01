import type { Guide } from "../guide";

export default {
  title: "Crop image free, circle or passport size",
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
    ["How do I crop a picture to a circle?", "Choose “Circle”. What is outside becomes clear, so save it as PNG or WebP."],
    ["Can I make a passport or visa photo?", "You can crop to the right number of pixels. Offices also have rules for the background and the size of the head, so read their current rules first."],
    ["How do I crop to exact pixels?", "Type the width, height and position below the shapes."],
    ["Can I save the crop in several sizes?", "Yes. Turn on “Save in several sizes” and choose them. You get one file for each size."],
    ["Does cropping lower the quality?", "The part that you keep is not made smaller or larger. A JPG is saved once more, which you hardly see, and PNG loses nothing."],
    ["How do I crop a picture to 16:9 or 4:5?", "Press that shape. The frame then keeps it while you move and resize it."],
    ["Can I get the cut off part back?", "Not from the new picture. Your original is not changed, so you can always crop it again."],
  ],
  related: ["resize-image", "square-image", "round-corners", "rotate-image"],
} satisfies Guide;
