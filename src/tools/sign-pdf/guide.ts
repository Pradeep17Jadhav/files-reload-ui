import type { Guide } from "../guide";

export default {
  title: "Sign PDF free, no upload, no account",
  description: "Sign a PDF online: draw, type or upload your signature and place it on any page. Free, no account, no watermark, and your PDF is never uploaded.",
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
    ["Is this a digital signature with a certificate?", "No. It puts a picture of your signature on the page, as if you signed on paper. If a contract asks for a certificate, you need another service. For rent agreements, offers and internal forms, a picture is often what people expect. Banks and public offices may have rules of their own."],
    ["Can I use a photo of my signature?", "Yes. Choose “Picture”. With “Make the paper clear” on, the white paper around the ink disappears. Sign with a dark pen on white paper and take the photo in good light. Crop it close to the ink, so that it is easy to place."],
    ["Is my signature stored anywhere?", "No. It is not uploaded or saved, not even in your browser. It is gone when you close the page. This also means that you have to draw it again next time. Keep a picture of your signature on your device if you sign often."],
    ["How do I put my initials on every page?", "Make them like a signature, place them once, and press “Same place on every page”. Then remove it from the pages that do not need it, such as the cover."],
    ["Can I sign a PDF on my phone?", "Yes. Draw your signature with a finger, or type your name. You need no app and no account. Zoom in to place it exactly on the line. You can save the signed PDF on the phone and send it from there."],
    ["Is such a signature valid?", "For many everyday papers it is accepted, but that depends on your country and on who asks for it. When in doubt, ask them whether a picture of a signature is enough. Some contracts, such as those about land, often need more than that by law. This page cannot give legal advice."],
    ["Can two people sign the same PDF?", "Yes. One signs and sends the new file on, and the other opens that file here and adds a signature. Both signatures stay on the page. Agree on who signs last, so that everybody has the same final file."],
  ],
  related: ["fill-pdf", "protect-pdf", "merge-pdf", "scan-to-pdf"],
} satisfies Guide;
