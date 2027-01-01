import type { Guide } from "../guide";

export default {
  title: "QR code generator link, Wi-Fi, UPI, free",
  how: "How to make a QR code",
  steps: [
    "Choose “Link or text”, “Wi-Fi” or “UPI”, and fill in the fields.",
    "Change the color, the shape and the size if you like.",
    "Scan it with your phone to test it, and download it as PNG or SVG.",
  ],
  facts: [
    ["Makes", "QR codes for links, text, Wi-Fi and UPI payments"],
    ["Saves", "PNG of 500 to 4000 pixels, or SVG"],
    ["Expires", "Never"],
  ],
  questions: [
    ["Does the QR code expire?", "No. What you type is in the code itself, and nothing goes through us. It works as long as the link in it works."],
    ["How do I make a QR code for my Wi-Fi?", "Choose “Wi-Fi”, and type the name and password of the network. Guests scan it and are connected without typing."],
    ["How do I make a UPI payment QR code?", "Choose “UPI”, and type your UPI ID and name. Leave the amount empty to let the payer choose. Pay a small amount to test it first."],
    ["Which size do I need for printing?", "Take the SVG, which stays sharp at any size. Print the code at least 2 cm wide, and larger for posters."],
    ["Can I change the color of a QR code?", "Yes. Keep the code dark and the background light, since many phones cannot read it the other way around."],
    ["Can I change the link after I printed the code?", "No. The link is in the code itself. Use an address of your own that you can point to another page later."],
    ["Why does my QR code look so full?", "The more text is in it, the smaller its squares get. A short link gives a simple code that is easier to scan."],
  ],
  related: ["qr-code-scanner", "image-color-picker", "watermark-image", "favicon-generator"],
} satisfies Guide;
