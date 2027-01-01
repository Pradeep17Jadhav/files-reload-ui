import type { Guide } from "../guide";

export default {
  title: "Erase objects from photo free, no upload",
  how: "How to remove an object from a photo",
  steps: [
    "Drop a photo on the page.",
    "Paint over what should go. It disappears as soon as you let go.",
    "Paint again over what is left, press “Save picture” and download it.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Brush", "From very fine to a quarter of the picture"],
    ["Works best for", "Small things on an even background"],
  ],
  questions: [
    ["Can it remove a person from a photo?", "Yes, if they are small or in front of something even, such as sky, sand or a wall. In front of a busy scene, the filled place may look odd."],
    ["What is put in the place of the object?", "Pieces from around it. Nothing is invented by an online service, so it cannot know what was really behind it."],
    ["How do I get a better result?", "Paint a little over the edge of the object and its shadow, and do large things in several small steps."],
    ["Can I undo a stroke that went wrong?", "Yes. Take it back, and paint again with a smaller brush."],
    ["Can I remove dust, scratches or spots from an old photo?", "Yes, this works well, since they are small. Use a fine brush and go along each scratch."],
    ["Does it work without the internet service of a company?", "Yes. The empty place is filled by code that runs in your browser. Your photo is not sent anywhere."],
  ],
  related: ["remove-background", "blur-faces", "photo-editor", "crop-image"],
} satisfies Guide;
