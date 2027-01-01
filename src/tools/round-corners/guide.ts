import type { Guide } from "../guide";

export default {
  title: "Round corners on an image, free",
  how: "How to round the corners of an image",
  steps: [
    "Drop one or more pictures on the page.",
    "Move the slider for the radius, or set each corner on its own.",
    "Press “Round corners” and download the pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Radius", "In percent or in pixels"],
    ["Background", "Clear or a solid color"],
  ],
  questions: [
    ["Why are the corners white in another program?", "The picture was probably saved as JPG, which cannot be clear. Choose PNG or WebP with a transparent background."],
    ["Can I round only the top corners?", "Yes. Turn on “Set each corner on its own” and leave the others at 0."],
    ["How do I make a full circle?", "Use Crop image and choose “Circle”. With a square picture, a radius of 50% gives the same."],
    ["How round should the corners of a logo or screenshot be?", "2 to 5% looks calm on a screenshot. About 20% looks like the icon of an app."],
    ["Percent or pixels, which should I use?", "Percent gives pictures of different sizes the same look. Pixels give every picture exactly the same radius."],
    ["Can I fill the corners with a color?", "Yes. Choose a solid color as the background, for example the color of your page. JPG works then too."],
  ],
  related: ["crop-image", "add-border", "square-image", "remove-background"],
} satisfies Guide;
