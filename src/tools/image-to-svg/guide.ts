import type { Guide } from "../guide";

export default {
  title: "Image to SVG vectorize PNG or JPG, free",
  how: "How to convert PNG or JPG to SVG",
  steps: [
    "Drop a logo or drawing on the page.",
    "Choose how many colors and how much detail it should have.",
    "Press “Convert to SVG” and download the drawing.",
  ],
  facts: [
    ["Opens", "PNG, JPG, WebP and more, several at once"],
    ["Saves", "SVG with real shapes"],
    ["Colors", "2 to 48"],
  ],
  questions: [
    ["Does it work with photos?", "A photo turns into a poster of flat colors. That can look nice, but the file gets large. It is made for logos, icons and drawings."],
    ["How do I get clean edges?", "Start with a large, sharp picture, and use as few colors as the logo really has."],
    ["Can I edit the SVG afterwards?", "Yes. It is made of shapes, so programs such as Inkscape, Illustrator and Figma can change it."],
  ],
  related: ["convert-image", "remove-background", "image-color-picker", "favicon-generator"],
} satisfies Guide;
