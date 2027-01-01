import type { Guide } from "../guide";

export default {
  title: "Invoice generator with GST, free PDF",
  how: "How to make a GST invoice",
  steps: [
    "Choose the kind of document, and type its number and date.",
    "Fill in your details, those of the customer, and the items.",
    "Check the preview, and download the PDF.",
  ],
  facts: [
    ["Makes", "Tax invoice, invoice without GST, bill of supply and receipt"],
    ["Tax", "CGST and SGST or UTGST within a state, IGST between states"],
    ["Items", "Up to 200, with HSN or SAC, discount and a GST rate each"],
    ["Saves", "PDF in A4"],
  ],
  questions: [
    ["How does it choose between CGST, SGST and IGST?", "By the place of supply. In your own state the tax has two halves, and in any other state it is IGST. You can change the place."],
    ["Can I write in Hindi, Marathi or Tamil?", "Yes. Words in Indian scripts are saved as sharp pictures, so they look right, but cannot be searched or copied in the PDF."],
    ["Are my business details saved?", "Only if you turn on “Remember my details in this browser”. They stay on this device, and are deleted when you turn it off."],
    ["Is the invoice valid for GST?", "It has places for the usual details of a tax invoice, but this is no tax advice. E-invoices with a QR code, exports and cess are not covered."],
  ],
  related: ["sign-pdf", "merge-pdf", "protect-pdf", "qr-code-generator"],
} satisfies Guide;
