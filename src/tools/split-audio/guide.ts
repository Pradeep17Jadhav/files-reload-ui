import type { Guide } from "../guide";

export default {
  title: "Split audio MP3 into parts, free",
  how: "How to split an audio file into parts",
  steps: [
    "Drop one or more sounds on the page.",
    "Play to a place and press “Split here”, or split into equal parts, every few minutes or at every silence.",
    "Name the parts, and choose those to save.",
    "Press “Split” and download the files, one by one or as a ZIP.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Ways to split", "Marks, equal parts, minutes and silence"],
    ["Parts", "Up to 500 for each file"],
  ],
  questions: [
    ["How do I split a long recording into songs?", "Choose “At every silence”. Each pause between the songs becomes a cut. Move or remove marks that are wrong."],
    ["How do I cut an audiobook into pieces of 10 minutes?", "Choose “Every few minutes” and type 10."],
    ["Can I name the parts?", "Yes. A name you type becomes the name of the file and its title."],
  ],
  related: ["trim-audio", "join-audio", "remove-silence", "song-details"],
} satisfies Guide;
