import type { Guide } from "../guide";

export default {
  title: "Image color picker HEX, RGB and HSL, free",
  how: "How to get a color code from a picture",
  steps: [
    "Drop a picture on the page.",
    "Click any place to pick its color, or use the main colors that were found.",
    "Copy a code, or save all colors as text, CSS or JSON.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC, SVG and more, one at a time"],
    ["Codes", "HEX, RGB and HSL"],
    ["Main colors", "2 to 12"],
  ],
  questions: [
    ["How do I find the HEX code of a logo?", "Open the logo here and click it. Press the button beside the code to copy it."],
    ["Are the colors exact?", "Yes, they are read from the picture itself. A JPG may have slightly different shades side by side, so pick from the middle of an area."],
    ["Can I get a palette for my website?", "Yes. Set how many main colors you want, and save them as CSS variables."],
    ["What is the difference between HEX, RGB and HSL?", "They are three ways to write the same color. HEX and RGB say how much red, green and blue it has, and HSL gives its tone, strength and lightness."],
    ["How do I pick a color from a website?", "Take a screenshot of it, and drop or paste it here. Then click the color."],
    ["Can I save the colors for a program?", "Yes. Save them as text, as CSS variables or as JSON, with the codes as HEX, RGB or HSL."],
  ],
  related: ["image-to-svg", "photo-editor", "favicon-generator", "qr-code-generator"],
} satisfies Guide;
