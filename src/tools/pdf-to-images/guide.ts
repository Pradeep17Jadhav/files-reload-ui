import type { Guide } from "../guide";

export default {
  title: "PDF to images JPG, PNG or WebP, free",
  how: "How to convert a PDF to JPG or PNG",
  steps: [
    "Drop one or more PDFs on the page.",
    "Choose JPG, PNG or WebP, the resolution, and all pages or only some.",
    "Press “Convert to images”. Download single pictures, or all as a ZIP.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Saves", "JPG, PNG or WebP"],
    ["Resolution", "96, 150, 300 or 600 DPI"],
  ],
  questions: [
    ["Which resolution should I choose?", "150 DPI is good for screens and chats. Choose 300 DPI for printing, and 600 DPI for very small text."],
    ["JPG or PNG, which is better?", "PNG keeps text and lines perfectly sharp. JPG is smaller for pages with photos."],
    ["Can I convert only one page?", "Yes. Choose “Chosen pages”, and click the page or type its number."],
    ["How do I get only the photos out of the PDF?", "Use Extract images. It saves the pictures inside the PDF, without the text around them."],
    ["Can I turn a whole PDF into pictures at once?", "Yes. Keep all pages, and download the pictures together as a ZIP. Every page becomes one picture."],
    ["How do I put a PDF page into PowerPoint or Word?", "Save the page as PNG with 150 or 300 DPI, and insert that picture into your slide or document."],
    ["How large are the pictures at 300 DPI?", "An A4 page has about 2480 × 3508 pixels then. At 150 DPI it is half of that on each side."],
  ],
  related: ["images-to-pdf", "extract-images", "ocr-pdf", "compress-image"],
} satisfies Guide;
