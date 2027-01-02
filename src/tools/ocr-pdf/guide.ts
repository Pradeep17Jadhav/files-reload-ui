import type { Guide } from "../guide";

export default {
  title: "OCR PDF in 24 languages, free, no upload",
  description: "OCR for scanned PDFs and photos: make a searchable PDF or plain text in 24 languages, Hindi included. Free, no sign-up, and no scan is uploaded.",
  how: "How to read text from a scanned PDF or photo",
  steps: [
    "Drop scans, PDFs or photos on the page.",
    "Choose the language of the text, and a second one if the page has two.",
    "Choose a PDF that you can search, or plain text.",
    "Press “Read the text” and download the result.",
  ],
  facts: [
    ["Opens", "PDF, JPG, PNG, HEIC, TIFF and other pictures"],
    ["Saves", "Searchable PDF or a text file"],
    ["Languages", "24, such as English, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Arabic, Chinese, Japanese, French, German and Spanish"],
  ],
  questions: [
    ["Are my scans sent to a server to be read?", "No. The text is read on your own device. Only the files for a language are downloaded the first time, up to 10 MB. That makes it fit for contracts, medical letters and other private papers. The language files are kept by your browser for the next time."],
    ["Can it read handwriting?", "Not well. It is made for printed text. Neat block letters may work, but check them. Old prints with unusual letters are hard as well. For a short note, typing it is often faster."],
    ["Why are there mistakes in the text?", "The usual reasons are a blurred or dark scan, or the wrong language. A sharp scan of 300 DPI gives the best result. Lay the paper flat, use good light, and keep the text level. Then check numbers and names in the result, since those matter most."],
    ["What happens to pages that have text already?", "They are left as they are. Only pages without text are read. So you can use a PDF in which only some pages were scanned. Nothing is added twice."],
    ["Can I copy text from a photo?", "Yes. Drop the photo, choose “Plain text” and press “Read the text”. Then press “Copy text”, or download it as a text file. This works for book pages, signs, receipts and screenshots. Columns and tables lose their layout in plain text."],
    ["Does a searchable PDF look different from my scan?", "No. Your scan stays as it is. The text lies behind it, unseen, so that you can search, select and copy it. You can find a word with Ctrl and F, and your computer finds the file by its content too."],
    ["Can it read a page in two languages?", "Yes. Choose the main one as “Language of the text” and the other as “Second language”, such as Hindi and English. Choose a second language only when the page really has one. More languages make reading slower and can cause mistakes."],
  ],
  related: ["scan-to-pdf", "pdf-to-excel", "compress-pdf", "pdf-to-images"],
} satisfies Guide;
