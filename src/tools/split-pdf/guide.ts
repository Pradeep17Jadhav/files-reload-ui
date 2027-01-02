import type { Guide } from "../guide";

export default {
  title: "Split PDF by pages or ranges, free",
  description: "Split a PDF into single pages, page ranges or groups of pages, and download them as a ZIP. Free, no sign-up, and your PDF is never uploaded.",
  how: "How to split a PDF",
  steps: [
    "Drop your PDF on the page, or choose it from your device.",
    "Click the pages you want, type ranges such as 1-3, 4-10, or choose “Every few pages” or “One file per page”.",
    "Press “Split PDF”. Download the files one by one, or all together as a ZIP.",
  ],
  facts: [
    ["Opens", "PDF, one file at a time"],
    ["Saves", "One PDF for each range, page or group of pages"],
    ["Quality", "Pages are copied as they are"],
  ],
  questions: [
    ["How do I split a PDF into single pages?", "Choose “One file per page” and press “Split PDF”. You get every page as its own PDF, and can download them all in one ZIP. A PDF with 30 pages then gives 30 files, each with its page number in the name. This is handy for invoices or payslips that were scanned in one go."],
    ["Can I split a PDF by page ranges?", "Yes. Each range that you type becomes a file, so 1-3, 4-10 makes two files. The ranges may leave pages out. A page can also be in two ranges, such as a cover that belongs to both parts."],
    ["Does splitting lower the quality?", "No. The pages are not drawn again, so text, links and pictures look as they did. The parts can still be searched, copied from and printed like the original."],
    ["How do I save only a few pages as one file?", "Use Extract pages. It puts all the pages you choose into one new PDF. Split PDF is better when you want several files out of one, such as one for each chapter."],
    ["How do I split a PDF into parts of 10 pages?", "Choose “Every few pages” and type 10 as the pages in each file. The last file holds what is left. For a PDF with 48 pages, that makes four files with 10 pages and one with 8."],
    ["Can I split a large PDF so that it fits into an email?", "Yes. Cut it into groups of pages and send them one by one. If you need it in one piece, try Compress PDF first. Parts with many photos are larger than parts with text, so check the size of each file before you send it."],
    ["Can I split a PDF that has a password?", "Take the password off with Unlock PDF first. You need to know it for that. You can lock the parts again with Protect PDF if they are private."],
  ],
  related: ["extract-pages", "merge-pdf", "remove-pages", "rearrange-pdf"],
} satisfies Guide;
