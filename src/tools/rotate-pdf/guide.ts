import type { Guide } from "../guide";

export default {
  title: "Rotate PDF and save it, free, no upload",
  description: "Rotate PDF pages by 90 or 180 degrees and save them that way for good. Turn all pages or only some. Free, no sign-up, and no file is uploaded.",
  how: "How to rotate a PDF and save it",
  steps: [
    "Drop one or more PDFs on the page.",
    "Choose right 90°, 180° or left 90°, for all pages or only some.",
    "Press “Rotate PDF” and download the file.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Turns", "90° right, 180° and 90° left"],
    ["Quality", "Nothing is drawn again, so nothing is lost"],
  ],
  questions: [
    ["How do I rotate only one page?", "Choose “Chosen pages” and type its number, or click the page. The other pages stay upright. This is useful when a wide table or a drawing lies on its side in the middle of a report."],
    ["Will the PDF stay rotated?", "Yes. The turn is saved in the file, so every reader and printer shows it that way. You do not have to turn it again each time you open it, and the person you send it to sees it upright too."],
    ["Can I turn a page by only a few degrees?", "No, only by quarter turns. For a photo of paper that is not straight, use Scan to PDF. It finds the edges of the sheet and lays the page flat and straight."],
    ["How do I fix a scan that is upside down?", "Choose “180°” and press “Rotate PDF”. If only some pages are wrong, choose those pages first. This happens when paper was put into the scanner the wrong way around. Text that can be searched stays that way."],
    ["Why does my PDF open sideways every time?", "Turning the view in a PDF reader often changes nothing in the file. Here the turn is saved in the PDF itself. With the new file, the page is upright in Adobe Reader, in the browser, on the phone and in print."],
    ["Can I turn several PDFs in one go?", "Yes. Drop them together, and the same turn is used for all of them. Files that need different turns are best done one after the other."],
  ],
  related: ["rearrange-pdf", "crop-pdf", "resize-pdf", "rotate-image"],
} satisfies Guide;
