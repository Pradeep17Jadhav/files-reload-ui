import type { Guide } from "../guide";

export default {
  title: "Image in many sizes at once, as a ZIP",
  description: "Save one image in many sizes at once, from 16 to 1024 pixels or your own, and download a ZIP. Free, no sign-up, and nothing is uploaded.",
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
    ["Which picture should I start with?", "An SVG stays sharp in every size. Otherwise, use a picture at least as large as the largest size you need. For app icons, that means 1024 × 1024 pixels. Making a small logo larger only makes it soft."],
    ["Can I add sizes that are not square?", "Yes. Type a width and a height, and press the button to add them. This is useful for banners, previews and ads, such as 300 × 250 or 728 × 90 pixels."],
    ["What happens if my picture is not square?", "You choose: show all of it with clear sides, cut what does not fit, or stretch it. For logos, clear sides are best, since nothing is lost. For photos, cutting looks better."],
    ["Is this the right tool for a favicon?", "It makes plain pictures. Favicon generator also makes the ICO file, the phone icons and the lines for your page. Use this tool for app icons, buttons, avatars or pictures for a design, where you only need the files."],
    ["Which sizes do app icons need?", "iPhone apps need 1024 pixels for the store, and Android apps 512. Other sizes depend on your tools, so read what they ask for. Programs such as Xcode can make the smaller ones out of the large one. Older projects ask for each size by itself."],
    ["How are the files named?", "With their size in the name, so that you can tell them apart in the ZIP. You can put them into your project without renaming them one by one."],
    ["Are small sizes made from the large picture each time?", "Yes. Every size is made from your original, so no size suffers from another one. This keeps small icons as sharp as they can be."],
  ],
  related: ["favicon-generator", "resize-image", "convert-image", "compress-image"],
} satisfies Guide;
