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
    ["Why should I turn a logo into SVG?", "An SVG stays sharp at any size, from a button to a banner. Printers, sign makers and cutting machines often ask for it."],
    ["Why does my SVG look rough?", "The picture was probably small or a blurred JPG. Use a larger one, fewer colors, and “Simple shapes” as the detail."],
    ["Is the text in the logo still text?", "No. Letters become shapes, so you cannot type in them. They keep their look on every computer."],
  ],
  related: ["convert-image", "remove-background", "image-color-picker", "favicon-generator"],
} satisfies Guide;
