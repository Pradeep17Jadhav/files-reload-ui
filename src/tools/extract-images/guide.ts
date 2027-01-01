import type { Guide } from "../guide";

export default {
  title: "Extract images from PDF in full size, free",
  how: "How to extract images from a PDF",
  steps: [
    "Drop one or more PDFs on the page.",
    "Turn on “Also save tiny pictures” if you need icons too.",
    "Press “Extract images”. Download single pictures, or all as a ZIP.",
  ],
  facts: [
    ["Opens", "PDF, several at once"],
    ["Saves", "JPG as stored in the PDF, all others as PNG"],
    ["Left out", "Pictures under 48 pixels, unless you want them"],
  ],
  questions: [
    ["Do the pictures lose quality?", "No. They come out in the size that is stored in the PDF. JPG pictures are not even changed."],
    ["Why is a drawing or a chart missing?", "It may be made of lines and text, and not be a picture at all. Save the whole page with PDF to images then."],
    ["Why is a picture smaller than I hoped?", "The PDF only holds it in that size. Many programs shrink pictures when they write a PDF."],
    ["Can I get the pictures from several PDFs at once?", "Yes. Drop all the files together, and download the pictures as a ZIP."],
    ["Can I get the logo out of a PDF?", "Yes, if it is stored as a picture. Many logos are drawn with lines, and those do not come out here. Save the page with PDF to images then."],
    ["May I use the pictures I find in a PDF?", "That depends on who owns them. Ask for permission before you publish pictures that are not yours."],
  ],
  related: ["pdf-to-images", "compress-image", "convert-image", "images-to-pdf"],
} satisfies Guide;
