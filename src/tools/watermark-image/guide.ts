import type { Guide } from "../guide";

export default {
  title: "Watermark image with text or logo, free",
  description: "Add a text or logo watermark to photos online, for one picture or hundreds at once. Set place, size and opacity. Free, and no photo is uploaded.",
  how: "How to add a watermark to photos",
  steps: [
    "Drop one or more pictures on the page.",
    "Type your name, or choose a picture of your logo.",
    "Set its size, place, angle and opacity, and press “Add watermark”.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Watermarks", "Text of up to 120 letters, or a picture"],
    ["Place", "Anywhere on the picture, or repeated over all of it"],
  ],
  questions: [
    ["Can I watermark a hundred photos at once?", "Yes. Drop them together. The mark grows with each photo, so it looks the same on all. Place and size are measured on each photo, so wide and upright pictures can be mixed. All of them come in one ZIP."],
    ["How do I make it hard to remove?", "Turn on “Repeat over the whole area”. A small mark in a corner can simply be cropped away. At an opacity of 20 to 30%, it does not spoil the photo. No mark is completely safe, but this takes real work to remove."],
    ["How do I write the © sign?", "It is in the example text, so you can copy it from here: ©. Follow it with your name and the year. It tells people who made the photo and when. In most countries, your photo is protected even without the sign."],
    ["Where should I put my watermark?", "Close to the main thing in the picture, since a mark at the edge can be cropped away. A low opacity keeps it from disturbing. Near the middle of the lower third is a good place for portraits. Use white on dark photos and dark gray on light ones."],
    ["Which logo file works best?", "A PNG, WebP or SVG with a clear background. A JPG brings its white box along. If you only have such a JPG, take its background away with Remove background first."],
    ["Can I watermark photos without uploading them?", "Yes. The mark is added in your browser, and the photos never leave your device. Your originals stay without a mark. This matters for photos that are not published yet, and for pictures of customers. Keep the originals in a folder of their own."],
  ],
  related: ["watermark-pdf", "compress-image", "resize-image", "remove-metadata"],
} satisfies Guide;
