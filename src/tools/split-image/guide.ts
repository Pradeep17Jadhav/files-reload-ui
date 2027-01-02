import type { Guide } from "../guide";

export default {
  title: "Split image into a grid for Instagram",
  description: "Split an image into a grid of 3 x 3, 3 x 1 or any number of equal pieces for Instagram or posters. Free, no sign-up, and nothing is uploaded.",
  how: "How to split an image into a grid",
  steps: [
    "Drop a picture on the page.",
    "Press a grid such as 3 × 3, or type the pieces across and down.",
    "Choose a shape for the pieces if you need one, and press the button to split.",
    "Download all pieces as a ZIP.",
  ],
  facts: [
    ["Opens", "JPG, PNG, WebP, HEIC and more, one at a time"],
    ["Pieces", "Up to 20 across and 20 down"],
    ["Names", "Numbered from the top left, row by row"],
  ],
  questions: [
    ["In which order do I post a grid on Instagram?", "Start with the last piece and end with piece 1, since the newest post is shown first. The pieces are numbered, so you only have to go backwards. Post them soon after each other, because the picture looks broken until the last one is there."],
    ["Can I split a wide photo for a carousel?", "Yes. Use 3 × 1, or as many pieces as you want slides, and choose 4:5 as the shape of each piece. People then swipe through one wide picture. Choose a photo in which something important goes on from slide to slide."],
    ["Is part of the picture lost?", "Only if you choose a shape for the pieces that does not fit the picture. With “Free”, every pixel is in one of the pieces. Then look at the preview, so that no face or word is cut off at the edge."],
    ["Which grid do I need for three posts in a row?", "3 × 1, which is three pieces across and one down. For nine posts that fill three rows, take 3 × 3. Check how your profile shows posts first, since apps change the shape of their grid from time to time. A new row also shifts when you post something else later."],
    ["Can I print a large poster on several sheets?", "Yes. Split the picture into pieces with the shape of your paper, print each piece and put them together. Start with a large picture, so that it stays sharp. For a sharp poster, you need about 100 to 150 pixels for each inch of paper. Leave a small edge for the glue."],
    ["Do the pieces lose quality?", "They are not made smaller. Still, each piece has only a part of the pixels, so start with a large picture. With 3 × 3, a photo that is 3000 pixels wide gives pieces of 1000 pixels. That is about what Instagram shows."],
  ],
  related: ["join-images", "crop-image", "square-image", "resize-image"],
} satisfies Guide;
