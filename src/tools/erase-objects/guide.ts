import type { Guide } from "../guide";

export default {
  title: "Erase objects from photo free, no upload",
  description: "Erase objects, people, spots or dates from a photo: paint over them and the gap is filled. Free online, no sign-up, and nothing is uploaded.",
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
    ["Can it remove a person from a photo?", "Yes, if they are small or in front of something even, such as sky, sand or a wall. In front of a busy scene, the filled place may look odd. Go in small steps from the outside to the middle. Strangers far away on a beach are easy, and someone who covers half of the picture is not."],
    ["What is put in the place of the object?", "Pieces from around it. Nothing is invented by an online service, so it cannot know what was really behind it. It works like a patchwork of sand, grass or sky from the same photo. So the filled place has the same light and grain as the rest."],
    ["How do I get a better result?", "Paint a little over the edge of the object and its shadow, and do large things in several small steps. Zoom in for fine work. If a pattern repeats in an odd way, paint over that place once more."],
    ["Can I undo a stroke that went wrong?", "Yes. Take it back, and paint again with a smaller brush. You can take back several strokes, one after the other, until the photo looks right."],
    ["Can I remove dust, scratches or spots from an old photo?", "Yes, this works well, since they are small. Use a fine brush and go along each scratch. For torn corners and large missing parts, it is not enough. Scan the old photo with at least 300 DPI before you start."],
    ["Does it work without the internet service of a company?", "Yes. The empty place is filled by code that runs in your browser. Your photo is not sent anywhere. There is no waiting line and no limit on how many photos you can do. Large photos take a few seconds for each stroke."],
  ],
  related: ["remove-background", "blur-faces", "photo-editor", "crop-image"],
} satisfies Guide;
