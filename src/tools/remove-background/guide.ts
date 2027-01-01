import type { Guide } from "../guide";

export default {
  title: "Remove background free, no upload",
  how: "How to remove the background of a picture",
  steps: [
    "Drop one or more pictures on the page. The background is found by itself.",
    "Fix mistakes with the brush: erase what should go, or bring back what is missing.",
    "Keep the background clear or choose a color, press “Save picture” and download it.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Saves", "PNG, WebP and others with a clear background, or any format with a color"],
    ["First use", "About 10 MB are downloaded once"],
  ],
  questions: [
    ["How do I get a white background?", "Choose “Solid color” as the background and take white. This suits shops and many forms."],
    ["Is my picture uploaded for this?", "No. What finds the background is downloaded to your browser, and your picture stays on your device."],
    ["Why are hair or fine parts not perfect?", "Fine hair, glass and busy scenes are hard. A clear subject on a calm background works best, and the brush helps with the rest."],
    ["Can I use the picture with a clear background in Word or Canva?", "Yes. Save it as PNG, and only the cut out part is seen on top of your page."],
  ],
  related: ["erase-objects", "crop-image", "square-image", "convert-image"],
} satisfies Guide;
