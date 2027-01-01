import type { Guide } from "../guide";

export default {
  title: "Photo editor free, no upload",
  how: "How to edit a photo",
  steps: [
    "Drop a photo on the page.",
    "Move the sliders for light and color, choose a filter, or press “Improve by itself”.",
    "Press “Text” to write on the photo.",
    "Press “Save picture” and download it.",
  ],
  facts: [
    ["Opens", "JPG, PNG, HEIC, WebP, camera RAW and more, one at a time"],
    ["Filters", "Vivid, warm, cool, faded, black and white, and sepia"],
    ["Text", "Several boxes, each with its own font, color and outline"],
  ],
  questions: [
    ["How do I add text to a photo?", "Press “Text”, add a box, type your words and drag the box to its place."],
    ["How do I make a photo black and white?", "Choose the filter “Black and white”, or the strong one for more contrast. The strength can be changed."],
    ["Can I crop the photo here too?", "Yes. “Crop, turn, resize” beside the file opens those tools without leaving the page."],
    ["Do I need an account?", "No. Open the page, edit the photo and save it. There is no sign-in, and no mark is put on your photo."],
    ["Is the quality of my photo reduced?", "All changes are made on the original pixels, and the photo is saved only once at the end. So it loses quality once at most."],
    ["Can I use it on a phone?", "Yes. It works in the browser of your phone, without an app. Large photos take a little longer there."],
    ["What does “Improve by itself” do?", "It measures the light, the contrast and the colors of your photo, and moves the sliders for you. You can change them after that."],
  ],
  related: ["photo-enhancer", "crop-image", "meme-generator", "erase-objects"],
} satisfies Guide;
