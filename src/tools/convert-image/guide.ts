import type { Guide } from "../guide";

export default {
  title: "Convert image HEIC, WebP, PNG to JPG, free",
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
    ["How do I turn HEIC photos from an iPhone into JPG?", "Drop them here, keep JPG as the format and press “Convert”. You can do many at once."],
    ["What happens to a transparent background in JPG?", "JPG cannot be transparent, so clear areas get a color that you choose. Use PNG or WebP to keep them clear."],
    ["Can I save pictures as HEIC?", "No. HEIC can be opened but not written. AVIF gives files that are about as small."],
    ["Does it convert animations?", "Only the first frame of a moving GIF or WebP is used. Make a new animation with Images to GIF."],
    ["Which format should I choose?", "JPG for photos that must open everywhere, PNG for logos and screenshots, and WebP or AVIF for small files on a website."],
    ["Does converting lower the quality?", "To PNG, BMP or TIFF, no. JPG, WebP and AVIF leave out a little, which you hardly see at a high quality."],
    ["Can I open a RAW photo from my camera?", "Yes. The large JPG that the camera stored inside the RAW file is used. The raw data itself is not developed."],
  ],
  related: ["compress-image", "resize-image", "images-to-pdf", "image-to-svg"],
} satisfies Guide;
