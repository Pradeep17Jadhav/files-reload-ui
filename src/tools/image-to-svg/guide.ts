import type { Guide } from "../guide";

export default {
  title: "Image to SVG vectorize PNG or JPG, free",
  description: "Convert PNG or JPG logos, icons and drawings to SVG vector files, with up to 48 colors. Free, no sign-up, and no picture is uploaded.",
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
    ["Does it work with photos?", "A photo turns into a poster of flat colors. That can look nice, but the file gets large. It is made for logos, icons and drawings. For a photo on a website, WebP or JPG is the better format. A drawing of a face or a simple silhouette can work well."],
    ["How do I get clean edges?", "Start with a large, sharp picture, and use as few colors as the logo really has. A black and white logo needs only 2. Too many colors turn the soft edge of each letter into thin shapes of its own."],
    ["Can I edit the SVG afterwards?", "Yes. It is made of shapes, so programs such as Inkscape, Illustrator and Figma can change it. You can change colors, take parts away and make it as large as you like. Programs for cutting machines, such as Cricut, can open it too."],
    ["Why should I turn a logo into SVG?", "An SVG stays sharp at any size, from a button to a banner. Printers, sign makers and cutting machines often ask for it. On a website, an SVG is often smaller than a PNG. Ask first if the company still has the original SVG, since that is always better."],
    ["Why does my SVG look rough?", "The picture was probably small or a blurred JPG. Use a larger one, fewer colors, and “Simple shapes” as the detail. Pictures with at least 1000 pixels give smooth lines. If the picture has a busy background, take that away first."],
    ["Is the text in the logo still text?", "No. Letters become shapes, so you cannot type in them. They keep their look on every computer. That is good for logos, because no font is needed. To change the words, write them again with the right font."],
  ],
  related: ["convert-image", "remove-background", "image-color-picker", "favicon-generator"],
} satisfies Guide;
