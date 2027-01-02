import type { Guide } from "../guide";

export default {
  title: "QR code scanner from an image, free",
  description: "Scan a QR code from an image, photo or screenshot online. Read links, Wi-Fi passwords, UPI and contacts safely. Free, and nothing is uploaded.",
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
    ["How do I scan a QR code that is on my screen?", "Take a screenshot and drop or paste it here. You do not need a second phone. This helps when a code is in an email, a PDF or a video call, and your phone is not at hand."],
    ["Is it safe to scan an unknown code?", "Here you see the whole address before you open anything. Look closely at the name of the website. Codes on parking meters and letters have been covered with false ones before. If the address looks strange, type the one you know by hand."],
    ["Can I see the Wi-Fi password in a code?", "Yes. The name of the network and its password are shown, so you can type them on a laptop. This works for codes on a router, on a card in a hotel or from a friend. The kind of security is shown too."],
    ["Why is my code not found?", "It may be blurred, cut off or very small. Crop the picture close to the code, or take a sharper photo from the front. The three large squares in the corners have to be in the picture. A code on a shiny or round surface is easier to read from a little further away."],
    ["How do I scan a QR code in a photo on my phone?", "Open this page on the phone and choose the photo. You can also take a new one. Screenshots from a chat work in the same way. Most phones can also read a code with their camera app."],
    ["Is my picture uploaded?", "No. The code is looked for in your browser. This matters for tickets, payments and Wi-Fi passwords. After the page has found the code, you can copy what is in it. Nothing is opened or paid by itself."],
    ["Can it read barcodes from shops?", "No, only QR codes. The striped codes on products are another kind. Most codes on tickets and menus are QR codes, which you know by the three squares in the corners."],
  ],
  related: ["qr-code-generator", "crop-image", "ocr-pdf", "photo-enhancer"],
} satisfies Guide;
