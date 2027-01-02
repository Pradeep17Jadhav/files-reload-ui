import type { Guide } from "../guide";

export default {
  title: "QR code generator link, Wi-Fi, UPI, free",
  description: "Make free QR codes for links, text, Wi-Fi and UPI payments. Choose color and shape, and save as PNG or SVG. Never expires, no sign-up, no tracking.",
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
    ["Does the QR code expire?", "No. What you type is in the code itself, and nothing goes through us. It works as long as the link in it works. Some other generators send people through an address of their own and ask for money later. Here, no scan is counted or tracked."],
    ["How do I make a QR code for my Wi-Fi?", "Choose “Wi-Fi”, and type the name and password of the network. Guests scan it and are connected without typing. This is good for a café, an office or guests at home. Use a network for guests, since everybody who scans the code can read the password."],
    ["How do I make a UPI payment QR code?", "Choose “UPI”, and type your UPI ID and name. Leave the amount empty to let the payer choose. Pay a small amount to test it first. It works with Google Pay, PhonePe, Paytm and other UPI apps. Print the name of your shop beside it, so that people can check who they pay."],
    ["Which size do I need for printing?", "Take the SVG, which stays sharp at any size. Print the code at least 2 cm wide, and larger for posters. People scan from about ten times the width, so a poster that is read from 2 meters away needs about 20 cm. Leave a white edge around the code."],
    ["Can I change the color of a QR code?", "Yes. Keep the code dark and the background light, since many phones cannot read it the other way around. Black, dark blue and dark green work best on white. Test the finished code with two different phones."],
    ["Can I change the link after I printed the code?", "No. The link is in the code itself. Use an address of your own that you can point to another page later. Another page can then take its place later without printing again. For plain text, Wi-Fi and UPI, a change always needs a new code."],
    ["Why does my QR code look so full?", "The more text is in it, the smaller its squares get. A short link gives a simple code that is easier to scan. Leave out parts of a link that are only for tracking, such as everything behind “?utm”. A higher protection against damage makes the code fuller too."],
  ],
  related: ["qr-code-scanner", "image-color-picker", "watermark-image", "favicon-generator"],
} satisfies Guide;
