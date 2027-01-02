import type { Guide } from "../guide";

export default {
  title: "Photo editor free, no upload",
  description: "Edit photos online: brightness, contrast, color, filters and text on your picture. Works with HEIC and RAW. Free, no sign-up, and nothing is uploaded.",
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
    ["How do I add text to a photo?", "Press “Text”, add a box, type your words and drag the box to its place. Choose a font, a color and an outline that stand out from the photo. A box can be moved at any time until you save the picture."],
    ["How do I make a photo black and white?", "Choose the filter “Black and white”, or the strong one for more contrast. The strength can be changed. Photos with clear shadows and shapes look best that way. Sepia gives a warm brown tone, as in very old photos."],
    ["Can I crop the photo here too?", "Yes. “Crop, turn, resize” beside the file opens those tools without leaving the page. The edits are then saved together with everything else, so you do not need to save the photo in between."],
    ["Do I need an account?", "No. Open the page, edit the photo and save it. There is no sign-in, and no mark is put on your photo. It also works on a computer where you may not install programs."],
    ["Is the quality of my photo reduced?", "All changes are made on the original pixels, and the photo is saved only once at the end. So it loses quality once at most. It is saved at full quality, unless you choose a smaller one. Keep the original all the same, so that you can start again."],
    ["Can I use it on a phone?", "Yes. It works in the browser of your phone, without an app. Large photos take a little longer there. Light, color, filters and text are all there. Use the phone upright, with the photo on top and the sliders below it."],
    ["What does “Improve by itself” do?", "It measures the light, the contrast and the colors of your photo, and moves the sliders for you. You can change them after that. Try this first for photos that look gray or too dark. It has no effect on sharpness, so a blurred photo stays blurred."],
  ],
  related: ["photo-enhancer", "crop-image", "meme-generator", "erase-objects"],
} satisfies Guide;
