import type { Guide } from "../guide";

export default {
  title: "Extract images from PDF in full size, free",
  description: "Extract images from a PDF in their original size and quality. Save all pictures as JPG or PNG in one ZIP. Free, no sign-up, no upload.",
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
    ["Do the pictures lose quality?", "No. They come out in the size that is stored in the PDF. JPG pictures are not even changed. This is better than a screenshot, which only has the size that you see on the screen."],
    ["Why is a drawing or a chart missing?", "It may be made of lines and text, and not be a picture at all. Save the whole page with PDF to images then. Programs such as Excel and PowerPoint often save charts as lines. At 300 DPI, a picture of the page is sharp enough to cut the chart out."],
    ["Why is a picture smaller than I hoped?", "The PDF only holds it in that size. Many programs shrink pictures when they write a PDF. If you need more detail, ask the author for the original photo. Making it larger afterwards adds no detail."],
    ["Can I get the pictures from several PDFs at once?", "Yes. Drop all the files together, and download the pictures as a ZIP. The name of each picture has the name of its PDF and the page, so you know where it came from."],
    ["Can I get the logo out of a PDF?", "Yes, if it is stored as a picture. Many logos are drawn with lines, and those do not come out here. Save the page with PDF to images then. If the logo comes out with a white box, Remove background can take it away."],
    ["May I use the pictures I find in a PDF?", "That depends on who owns them. Ask for permission before you publish pictures that are not yours. This counts for catalogs, books and studies in particular. Your own photos from an old PDF are of course fine."],
  ],
  related: ["pdf-to-images", "compress-image", "convert-image", "images-to-pdf"],
} satisfies Guide;
