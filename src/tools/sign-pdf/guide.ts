import type { Guide } from "../guide";

export default {
  title: "Sign PDF free, no upload, no account",
  how: "How to sign a PDF",
  steps: [
    "Drop your PDF on the page.",
    "Draw your signature, type your name, or use a picture of your signature.",
    "Drag it to its place. Click anywhere on a page to add another one.",
    "Press “Sign PDF” and download the signed file.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Ways to sign", "Draw, type or a picture"],
    ["Kind of signature", "A picture on the page, without a certificate"],
  ],
  questions: [
    ["Is this a digital signature with a certificate?", "No. It puts a picture of your signature on the page, as if you signed on paper. If a contract asks for a certificate, you need another service."],
    ["Can I use a photo of my signature?", "Yes. Choose “Picture”. With “Make the paper clear” on, the white paper around the ink disappears."],
    ["Is my signature stored anywhere?", "No. It is not uploaded or saved, not even in your browser. It is gone when you close the page."],
    ["How do I put my initials on every page?", "Make them like a signature, place them once, and press “Same place on every page”."],
  ],
  related: ["fill-pdf", "protect-pdf", "merge-pdf", "scan-to-pdf"],
} satisfies Guide;
