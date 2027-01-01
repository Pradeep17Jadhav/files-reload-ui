import type { Guide } from "../guide";

export default {
  title: "Favicon generator ICO and PNG, free",
  how: "How to make a favicon",
  steps: [
    "Drop your logo on the page.",
    "Set the room around it and the color behind it, and see it in a browser tab and on a phone.",
    "Press “Create icons” and download the ZIP.",
    "Put the files in the main folder of your site, and copy the lines into the head of your pages.",
  ],
  facts: [
    ["Opens", "SVG, PNG, JPG and more, one at a time"],
    ["Makes", "favicon.ico, PNG icons, Apple touch icon, Android icons and a manifest"],
    ["Best size", "SVG, or at least 512 × 512 pixels"],
  ],
  questions: [
    ["Which sizes does a favicon need?", "The ICO file holds 16, 32 and 48 pixels. Phones use 180, 192 and 512 pixels. All of them are in the ZIP."],
    ["Why do I still see the old icon on my site?", "Browsers keep icons for a long time. Open the site in a private window, or wait a day."],
    ["What is the maskable icon for?", "Android cuts icons into its own shape. This one has more room around your logo, so that nothing of it is cut off."],
    ["Can I make a favicon from a PNG or JPG?", "Yes. Use a square picture of at least 512 pixels. An SVG stays the sharpest."],
    ["What makes a good favicon?", "One simple shape or a single letter with strong colors. Fine lines and words cannot be read at 16 pixels."],
    ["Where do I put the files?", "In the main folder of your site, where your home page is. Copy the lines that are shown into the head of every page."],
  ],
  related: ["image-sizes", "image-to-svg", "round-corners", "convert-image"],
} satisfies Guide;
