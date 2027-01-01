import type { Guide } from "../guide";

export default {
  title: "Image in many sizes at once, as a ZIP",
  how: "How to save one image in many sizes",
  steps: [
    "Drop a logo or picture on the page.",
    "Press the sizes you need, or add your own.",
    "Press the button to make them, and download all as a ZIP.",
  ],
  facts: [
    ["Opens", "SVG, PNG, JPG, WebP and more, several at once"],
    ["Ready sizes", "16 to 1024 pixels"],
    ["Your own sizes", "Up to 8192 × 8192 pixels"],
  ],
  questions: [
    ["Which picture should I start with?", "An SVG stays sharp in every size. Otherwise, use a picture at least as large as the largest size you need."],
    ["Can I add sizes that are not square?", "Yes. Type a width and a height, and press the button to add them."],
    ["What happens if my picture is not square?", "You choose: show all of it with clear sides, cut what does not fit, or stretch it."],
    ["Is this the right tool for a favicon?", "It makes plain pictures. Favicon generator also makes the ICO file, the phone icons and the lines for your page."],
    ["Which sizes do app icons need?", "iPhone apps need 1024 pixels for the store, and Android apps 512. Other sizes depend on your tools, so read what they ask for."],
    ["How are the files named?", "With their size in the name, so that you can tell them apart in the ZIP."],
    ["Are small sizes made from the large picture each time?", "Yes. Every size is made from your original, so no size suffers from another one."],
  ],
  related: ["favicon-generator", "resize-image", "convert-image", "compress-image"],
} satisfies Guide;
