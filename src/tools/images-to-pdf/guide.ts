import type { Guide } from "../guide";

export default {
  title: "Images to PDF JPG, PNG, HEIC, free",
  description: "Convert JPG, PNG, HEIC and other images to one PDF. Set the page size, margin and order. Free, no sign-up, no watermark, and no photo is uploaded.",
  how: "How to turn JPG and other images into a PDF",
  steps: [
    "Drop your pictures on the page, or choose them from your device.",
    "Drag them into order, and choose the page size, margin and orientation.",
    "Press “Create PDF” and download it.",
  ],
  facts: [
    ["Opens", "JPG, PNG, HEIC, WebP, AVIF, TIFF, GIF, BMP, SVG, PSD and camera RAW"],
    ["Saves", "One PDF with a page for each picture"],
    ["Page size", "A4, US Letter, the size of the picture, or your own"],
  ],
  questions: [
    ["How do I put several JPG files into one PDF?", "Drop them all at once. Each picture becomes a page, in the order that you see. Drag the pictures to change the order, or sort them by name. This is the usual way to send several photos of a document as one file."],
    ["Can I turn iPhone photos (HEIC) into a PDF?", "Yes. HEIC photos are read on your device, so you do not have to convert them first. The same goes for WebP, AVIF and TIFF pictures. The PDF then opens on Windows and Android, where HEIC photos often do not."],
    ["Will my pictures be cropped?", "Not unless you want that. “Show all of it” keeps the whole picture, and “Fill the page” cuts what does not fit. The preview shows each page as it will be, so you see at once if something is cut off."],
    ["How do I make the PDF smaller?", "Large photos make a large PDF. Open the result in Compress PDF, or use Make files fit a limit from the start. A PDF with ten phone photos can easily have 30 MB. Forms and email often allow much less."],
    ["Can I turn a single photo into a PDF?", "Yes. One picture makes a PDF with one page. Many forms on the web ask for exactly that. It works for a certificate, an ID or a signed page that you took with your phone. If the paper lies crooked in the photo, use Scan to PDF instead."],
    ["How do I get a PDF without white borders?", "Choose the size of the picture as the page size, and “None” as the margin. The page is then as large as the picture. This suits photos and designs for the screen. For printing on paper, A4 with a small margin is the better choice."],
    ["Can pages be upright and sideways in the same PDF?", "Yes. With “Auto” as the orientation, each page follows the shape of its picture. You can also make all pages upright or all sideways."],
  ],
  related: ["scan-to-pdf", "merge-pdf", "compress-pdf", "pdf-to-images"],
} satisfies Guide;
