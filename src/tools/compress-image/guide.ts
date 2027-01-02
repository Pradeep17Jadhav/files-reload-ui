import type { Guide } from "../guide";

export default {
  title: "Compress image to 50 KB or 100 KB, free",
  description: "Compress JPG, PNG, WebP and HEIC images to 20 KB, 50 KB, 100 KB or any size. Many photos at once. Free, no sign-up, no image is uploaded.",
  how: "How to compress an image",
  steps: [
    "Drop one or more pictures on the page.",
    "Move the quality slider, or press “To a file size” and pick a limit such as 50 KB.",
    "Press “Compress”, compare before and after, and download the smaller pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, AVIF, HEIC and more, several at once"],
    ["Saves", "The same format, or another such as WebP or JPG"],
    ["Common limits", "20, 50, 100, 200 and 500 KB, 1 and 2 MB, or your own"],
  ],
  questions: [
    ["How do I compress a JPG to 50 KB?", "Press “To a file size” and choose 50 KB. If quality alone is not enough, the picture is also made a little smaller in pixels, unless you turn that off. This is what exam and job forms usually ask for. The result stays below the limit, and a note tells you if that was not possible."],
    ["Can I compress a PNG?", "Yes, and clear areas stay clear. Below a quality of 100 it is saved with fewer colors, up to 256, which often makes it less than half as large. With 100 every color stays, but it shrinks little. Logos, icons and screenshots with few colors hardly change. For a photo, WebP or JPG gives a smaller file than PNG."],
    ["Will I see a difference?", "At the usual quality of 75, most photos look the same. Drag the line in the preview to compare them closely. At 50 and less, fine patterns and smooth skies begin to suffer. Text in a picture shows it first."],
    ["Can I compress many photos at once?", "Yes. Drop them together, and download the results as one ZIP. All of them get the same quality or the same limit in KB. Your originals on the device stay as they are."],
    ["Which format gives the smallest picture?", "AVIF, and then WebP. JPG is a bit larger, but opens everywhere, so take it for forms and older programs. A photo is often about a quarter smaller as WebP than as JPG, and looks the same. Use these two for websites and apps."],
    ["How do I make a photo smaller for an online application?", "Read the limit on the form, press “To a file size” and choose it or a smaller one. Save as JPG if the form does not say otherwise. Forms often want between 20 and 100 KB, and a certain width and height too. Set those with Resize image or Crop image first."],
    ["Does compressing change the width and height?", "Not with the quality slider. With a file size as the goal, the picture can also lose some pixels, unless you turn that off. A picture from a phone has far more pixels than a website can show. Making it smaller with Resize image saves more than any quality setting."],
  ],
  related: ["resize-image", "convert-image", "compress-pdf", "crop-image"],
} satisfies Guide;
