import type { Guide } from "../guide";

export default {
  title: "Remove photo details EXIF and GPS, free",
  description: "Remove EXIF data and GPS location from photos before you share them. Check what a picture gives away. Free, many at once, and nothing is uploaded.",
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
    ["What can a photo tell others?", "Often where and when it was taken, and with which phone. Anyone who gets the file can read that. A photo taken at home can show where you live to within a few meters. That is a risk when you sell things online or post pictures of children."],
    ["Does WhatsApp or Instagram remove it for me?", "Many apps do when they shrink a photo, but not when you send it as a file or by email. Removing it first is the safe way. Cloud links and shared albums usually keep them as well. With a clean file, you do not have to remember how each app does it."],
    ["Does removing details change how my photo looks?", "No. The colors and the way the photo is turned stay the same. The file even gets a little smaller. Only the hidden text in it is gone."],
    ["Do the other image tools keep these details?", "No, they also remove them, unless you turn that off in their options. So you need this tool only when you want to remove the details and change nothing else."],
    ["How do I see whether a photo has a location in it?", "Drop it here. The page says whether photo details were found. On your computer, the properties of the file often show a map or coordinates. If you want to stop it from now on, turn off the location for the camera in the settings of your phone."],
    ["Does it work for screenshots?", "Yes, but screenshots rarely have a place or a camera in them. Look at what is in the picture itself, such as names and open tabs. To hide something that can be seen, use Blur faces in photos, which also covers names and addresses."],
    ["Does removing details lower the quality?", "No. In JPG, PNG and WebP they are cut out of the file, and the picture is not saved again. This is better than taking a screenshot of the photo, which has fewer pixels."],
  ],
  related: ["blur-faces", "compress-image", "pdf-details", "convert-image"],
} satisfies Guide;
