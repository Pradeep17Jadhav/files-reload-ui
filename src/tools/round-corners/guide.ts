import type { Guide } from "../guide";

export default {
  title: "Round corners on an image, free",
  description: "Round the corners of images and logos online, in percent or pixels, with a transparent background. Many at once. Free, and nothing is uploaded.",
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
    ["Why are the corners white in another program?", "The picture was probably saved as JPG, which cannot be clear. Choose PNG or WebP with a transparent background. JPG fills clear places with a color, which is white in most cases. WebP files are smaller than PNG and keep the corners clear too."],
    ["Can I round only the top corners?", "Yes. Turn on “Set each corner on its own” and leave the others at 0. This gives the look of a tab or of a card whose lower edge touches something else."],
    ["How do I make a full circle?", "Use Crop image and choose “Circle”. With a square picture, a radius of 50% gives the same. This is good for profile pictures and logos. With a wide picture, the same radius gives the shape of a pill."],
    ["How round should the corners of a logo or screenshot be?", "2 to 5% looks calm on a screenshot. About 20% looks like the icon of an app. In a presentation or on a website, use the same radius for all pictures. It looks calm and made on purpose."],
    ["Percent or pixels, which should I use?", "Percent gives pictures of different sizes the same look. Pixels give every picture exactly the same radius. So take percent for a mixed set of photos, and pixels when a design tells you the exact radius, such as 16 px."],
    ["Can I fill the corners with a color?", "Yes. Choose a solid color as the background, for example the color of your page. JPG works then too. Then no program can show white or black corners by mistake."],
  ],
  related: ["crop-image", "add-border", "square-image", "remove-background"],
} satisfies Guide;
