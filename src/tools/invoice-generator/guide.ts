import type { Guide } from "../guide";

export default {
  title: "Invoice generator with GST, free PDF",
  description: "Create a GST invoice, bill of supply or receipt as a PDF, with HSN codes, CGST, SGST and IGST worked out. Free, no sign-up, and nothing is uploaded.",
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
    ["How does it choose between CGST, SGST and IGST?", "By the place of supply. In your own state the tax has two halves, and in any other state it is IGST. You can change the place. The state of the customer is used unless you choose another one. In union territories without their own assembly, UTGST takes the place of SGST."],
    ["Can I write in Hindi, Marathi or Tamil?", "Yes. Words in Indian scripts are saved as sharp pictures, so they look right, but cannot be searched or copied in the PDF. So the name of your shop or customer can stand in their own language. Amounts and numbers stay real text."],
    ["Are my business details saved?", "Only if you turn on “Remember my details in this browser”. They stay on this device, and are deleted when you turn it off. On a shared computer, leave this off. The details of your customers are never remembered."],
    ["Is the invoice valid for GST?", "It has places for the usual details of a tax invoice, but this is no tax advice. E-invoices with a QR code, exports and cess are not covered. Who has to make e-invoices depends on the yearly turnover, and the limit has changed several times. Ask an accountant if you are not sure."],
    ["What has to be on a GST invoice?", "Among other things, both names and addresses, your GSTIN, a number and date, HSN or SAC codes, the taxable value, and each tax with its rate. The form has places for them. A tax invoice also needs the place of supply, if that is another state, and a signature. The number can have up to 16 characters and must not be used twice in a year."],
    ["When do I use a bill of supply?", "When you sell something without GST, for example goods that are exempt, or under the composition scheme. Choose “Bill of supply” as the kind of document. It shows no tax, since none may be charged there. For a payment that you have received, choose “Receipt”."],
    ["Can I add my logo and how to pay me?", "Yes. Add a logo under “You”, and your bank account or UPI ID under “More”. Your customer can then pay with the details on the PDF. To add a UPI code to scan, make one with QR code generator and send it along."],
  ],
  related: ["sign-pdf", "merge-pdf", "protect-pdf", "qr-code-generator"],
} satisfies Guide;
