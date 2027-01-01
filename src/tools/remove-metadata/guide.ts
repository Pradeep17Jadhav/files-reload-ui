import type { Guide } from "../guide";

export default {
  title: "Remove photo details EXIF and GPS, free",
  how: "How to remove location and EXIF data from photos",
  steps: [
    "Drop one or more photos on the page. You see whether they have hidden details.",
    "Press “Remove details”.",
    "Download the clean photos and share those.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Removes", "Place, date, camera and other hidden details"],
    ["Your originals", "Stay on your device as they are"],
  ],
  questions: [
    ["What can a photo tell others?", "Often where and when it was taken, and with which phone. Anyone who gets the file can read that."],
    ["Does WhatsApp or Instagram remove it for me?", "Many apps do when they shrink a photo, but not when you send it as a file or by email. Removing it first is the safe way."],
    ["Does removing details change how my photo looks?", "No. The colors and the way the photo is turned stay the same."],
    ["Do the other image tools keep these details?", "No, they also remove them, unless you turn that off in their options."],
    ["How do I see whether a photo has a location in it?", "Drop it here. The page says whether photo details were found. On your computer, the properties of the file often show a map or coordinates."],
    ["Does it work for screenshots?", "Yes, but screenshots rarely have a place or a camera in them. Look at what is in the picture itself, such as names and open tabs."],
    ["Does removing details lower the quality?", "No. In JPG, PNG and WebP they are cut out of the file, and the picture is not saved again."],
  ],
  related: ["blur-faces", "compress-image", "pdf-details", "convert-image"],
} satisfies Guide;
