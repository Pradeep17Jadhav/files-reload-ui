import type { Guide } from "../guide";

export default {
  title: "Convert image HEIC, WebP, PNG to JPG, free",
  description: "Convert HEIC, WebP, AVIF, PNG, SVG, PSD or RAW images to JPG, PNG and more. Many files at once. Free, no sign-up, and no photo is uploaded.",
  how: "How to convert an image to another format",
  steps: [
    "Drop one or more pictures on the page.",
    "Choose the format you need, such as JPG or PNG.",
    "Press “Convert” and download the new pictures.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, AVIF, HEIC, JPEG XL, GIF, BMP, TIFF, ICO, SVG, PSD and camera RAW"],
    ["Saves", "JPG, PNG, WebP, AVIF, JPEG XL, GIF, BMP, TIFF and ICO"],
    ["Largest picture", "200 megapixels"],
  ],
  questions: [
    ["How do I turn HEIC photos from an iPhone into JPG?", "Drop them here, keep JPG as the format and press “Convert”. You can do many at once. JPG photos can be opened on Windows, on Android and in nearly every upload form. To avoid HEIC from the start, choose “Most Compatible” under Camera and Formats in the settings of the iPhone."],
    ["What happens to a transparent background in JPG?", "JPG cannot be transparent, so clear areas get a color that you choose. Use PNG or WebP to keep them clear. White is the usual choice for documents and shops. A logo should stay PNG, WebP or SVG, so that it fits on any color."],
    ["Can I save pictures as HEIC?", "No. HEIC can be opened but not written. AVIF gives files that are about as small. For a small photo that opens everywhere, JPG is the better choice. AVIF works in all current browsers."],
    ["Does it convert animations?", "Only the first frame of a moving GIF or WebP is used. Make a new animation with Images to GIF. If you save a moving GIF as GIF again, it keeps moving. For JPG or PNG, you get one still picture."],
    ["Which format should I choose?", "JPG for photos that must open everywhere, PNG for logos and screenshots, and WebP or AVIF for small files on a website. When in doubt, take JPG for a photo and PNG for everything with text. ICO is for the icon of a website or a Windows program."],
    ["Does converting lower the quality?", "To PNG, BMP or TIFF, no. JPG, WebP and AVIF leave out a little, which you hardly see at a high quality. A JPG does not get better as PNG, only larger. What was lost when it was saved as JPG does not come back."],
    ["Can I open a RAW photo from my camera?", "Yes. The large JPG that the camera stored inside the RAW file is used. The raw data itself is not developed. This works for common cameras from Canon, Nikon, Sony and others. For real work on the raw data, use a program such as darktable or Lightroom."],
  ],
  related: ["compress-image", "resize-image", "images-to-pdf", "image-to-svg"],
} satisfies Guide;
