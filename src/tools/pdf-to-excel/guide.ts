import type { Guide } from "../guide";

export default {
  title: "PDF to Excel or CSV, free, no upload",
  description: "Convert PDF tables to Excel (XLSX) or CSV online, such as bank statements and price lists. Free, no sign-up, and the PDF is never uploaded.",
  how: "How to convert a PDF table to Excel",
  steps: [
    "Drop a PDF with tables on the page.",
    "Look at the table that was found, and choose Excel or CSV.",
    "Press “Convert to Excel”, and compare the result with the PDF before you rely on it.",
  ],
  facts: [
    ["Opens", "PDF with text, several at once"],
    ["Saves", "Excel (XLSX) or CSV"],
    ["Works best for", "Simple tables, such as lists and bank statements"],
  ],
  questions: [
    ["Can I convert a bank statement to Excel?", "Yes, if it has text that you can select. The statement stays on your device. Compare the sums afterwards. It works for credit card bills and lists of payments too. With the rows in Excel, you can sort, filter and add them up."],
    ["Why does it find no text in my PDF?", "It is probably a scan. Make it readable with OCR PDF first, and then convert that file. Try to select a word in the PDF. If that does not work, the page is only a picture of the text."],
    ["Are merged cells kept?", "No. Rows and columns are found by the room between words, so merged cells and cells with several lines need some work afterwards. Plain tables with one line in each row come out best. Headings over several columns may have to be moved by hand."],
    ["Can all pages go into one sheet?", "Yes. Turn on “All pages in one table”. Otherwise each page gets a sheet of its own. This is useful when a statement goes on over many pages. The heading of the table may then be there once for each page, so delete what you do not need."],
    ["Can I open the result in Google Sheets?", "Yes. Google Sheets and LibreOffice both open XLSX and CSV files. In Google Sheets, use “File” and then “Import”. Numbers can be used in sums right away."],
    ["Excel or CSV, which should I choose?", "Excel keeps several sheets in one file. CSV is plain text, and suits programs that import data. Accounting programs often ask for CSV. With several pages and no joint table, you get one CSV file for each page."],
    ["Is my bank statement uploaded?", "No. The table is read in your browser, and the file never leaves your device. That matters for account numbers and payments. Nothing of the statement is kept when you close the page."],
  ],
  related: ["ocr-pdf", "extract-pages", "compare-pdf", "pdf-to-images"],
} satisfies Guide;
