import type { Guide } from "../guide";

export default {
  title: "Blur faces in photos, free, no upload",
  description: "Blur faces, number plates and names in photos. Faces are found automatically, right on your device. Free, no sign-up, and no photo is uploaded.",
  how: "How to blur a face in a photo",
  steps: [
    "Drop one or more photos on the page. Faces are found by themselves.",
    "Check every photo. Drag a box or paint over anything that was missed.",
    "Choose blurred, squares or a solid color, and press “Blur”.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, several at once"],
    ["Hides with", "Blur, squares or a solid color"],
    ["Finds by itself", "Faces. Other things are marked by hand"],
  ],
  questions: [
    ["Are my photos sent away to find the faces?", "No. The search runs on your own device, and no face is stored or compared with others. This is different from services that send each picture to a server. It makes the tool fit for photos of children, patients or a protest."],
    ["Can it blur a number plate or a name?", "Yes. Drag a box over it, or use the brush. Only faces are found by themselves. Use it for screens, documents, house numbers and badges too. Boxes can be round or square, and as strong as you like."],
    ["Can a blur be undone by someone else?", "A weak blur over text or numbers can sometimes be guessed. Use a solid color for those, at an opacity of 100%. The same is true for large squares over short numbers, such as a PIN or a number plate. A face in strong blur cannot be brought back in real detail."],
    ["Why was a face not found?", "Small, turned or covered faces can be missed. Always look at each photo before you share it. Draw a box over it by hand. Look at the background, at mirrors and at photos on a wall too."],
    ["Which is safer, blur, squares or a solid color?", "A solid color. Nothing of the face is left under it. Strong blur and large squares are fine for most photos that you share. With a solid color, set the opacity to 100%. Otherwise some of the picture shines through."],
    ["Can I leave one face visible?", "Yes. Remove its box, and only the others are hidden. This is useful for a group photo in which only one person agreed to be shown."],
    ["Can I hide the faces of children before I post a photo?", "Yes, and it is a good habit. Check faces in the background and in mirrors too, and share the new file, not the original. Names on school clothes and the sign of the school can tell as much as a face, so cover those too."],
  ],
  related: ["erase-objects", "remove-metadata", "redact-pdf", "photo-editor"],
} satisfies Guide;
