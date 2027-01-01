import type { Guide } from "../guide";

export default {
  title: "Make files fit a limit for a form or email",
  how: "How to get PDFs and pictures under a size limit",
  steps: [
    "Drop all the PDFs and pictures that the form or the email asks for.",
    "Drag them into order, and choose the largest size that is allowed.",
    "Press “Make it fit” and download one PDF below that size.",
  ],
  facts: [
    ["Opens", "PDF, JPG, PNG, HEIC and other pictures"],
    ["Saves", "One PDF under your limit"],
    ["Common limits", "100 KB to 10 MB, Outlook.com email, or your own"],
  ],
  questions: [
    ["How do I send a PDF that is too large for email?", "Add it here and choose the limit of your mail service. Many services count an attachment about a third larger than the file, so stay well below the limit they name."],
    ["What is made smaller?", "The pictures, and only as far as needed. Text from your PDFs stays sharp."],
    ["What if the limit is too small?", "The tool stops before the pictures are ruined, and tells you that the limit was not reached. Fewer pages or a larger limit help."],
    ["Can I use it for one file only?", "Yes. One PDF or one photo works too, and comes out as a PDF under the limit."],
  ],
  related: ["compress-pdf", "merge-pdf", "compress-image", "images-to-pdf"],
} satisfies Guide;
