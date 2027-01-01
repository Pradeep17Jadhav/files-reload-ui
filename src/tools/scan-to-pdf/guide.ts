import type { Guide } from "../guide";

export default {
  title: "Scan to PDF with your phone, no app, free",
  how: "How to scan paper to PDF with a phone",
  steps: [
    "Take photos of the paper, or choose photos that you have.",
    "The paper is found by itself. Drag the corners if they are not right.",
    "Choose a look, such as “Clean, in color” or “Black and white”.",
    "Press “Create PDF” and download it.",
  ],
  facts: [
    ["Opens", "JPG, PNG, HEIC and other photos"],
    ["Looks", "Clean in color, clean in gray, black and white, or as in the photo"],
    ["Page size", "A4, US Letter or like the paper"],
  ],
  questions: [
    ["Do I need an app to scan with my phone?", "No. Open this page on your phone and press “Take a photo”. It works in the browser."],
    ["What if the corners of the paper are not found?", "Drag the four corners onto the paper yourself. A darker table below the paper helps next time."],
    ["Can I scan several pages into one PDF?", "Yes. Add a photo for each page and drag them into order. All of them become one PDF."],
    ["Can I search or copy the text in the scan?", "Not yet, since it is a picture. Open the result in OCR PDF to add text that you can search."],
    ["How do I get a good scan with a phone?", "Lay the paper on a dark, even table in good light, hold the phone above it, and keep your shadow off the page."],
    ["Which look should I choose?", "“Clean, in color” suits most papers. “Black and white” is best for plain text, and “As in the photo” for pictures."],
    ["Can I scan both sides of an ID card?", "Yes. Take one photo of each side, and both become pages of the same PDF."],
  ],
  related: ["ocr-pdf", "images-to-pdf", "compress-pdf", "merge-pdf"],
} satisfies Guide;
