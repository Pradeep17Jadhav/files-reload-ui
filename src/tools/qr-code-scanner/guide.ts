import type { Guide } from "../guide";

export default {
  title: "QR code scanner from an image, free",
  how: "How to scan a QR code from a picture",
  steps: [
    "Drop a picture or screenshot with a QR code on the page.",
    "Read what is in it. Nothing is opened by itself.",
    "Copy it, or save it as text.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC, screenshots and more, several at once"],
    ["Reads", "Links, Wi-Fi, UPI, contacts, events, email and text"],
    ["Several codes", "All codes in a picture are found and numbered"],
  ],
  questions: [
    ["How do I scan a QR code that is on my screen?", "Take a screenshot and drop or paste it here. You do not need a second phone."],
    ["Is it safe to scan an unknown code?", "Here you see the whole address before you open anything. Look closely at the name of the website."],
    ["Can I see the Wi-Fi password in a code?", "Yes. The name of the network and its password are shown, so you can type them on a laptop."],
    ["Why is my code not found?", "It may be blurred, cut off or very small. Crop the picture close to the code, or take a sharper photo from the front."],
    ["How do I scan a QR code in a photo on my phone?", "Open this page on the phone and choose the photo. You can also take a new one."],
    ["Is my picture uploaded?", "No. The code is looked for in your browser. This matters for tickets, payments and Wi-Fi passwords."],
    ["Can it read barcodes from shops?", "No, only QR codes. The striped codes on products are another kind."],
  ],
  related: ["qr-code-generator", "crop-image", "ocr-pdf", "photo-enhancer"],
} satisfies Guide;
