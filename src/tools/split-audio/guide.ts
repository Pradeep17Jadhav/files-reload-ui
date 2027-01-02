import type { Guide } from "../guide";

export default {
  title: "Split audio MP3 into parts, free",
  description: "Split MP3 and other audio files into parts: at your marks, by silence, into equal parts or every few minutes. Free, no sign-up, no upload.",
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
    ["How do I split a long recording into songs?", "Choose “At every silence”. Each pause between the songs becomes a cut. Move or remove marks that are wrong. This works for recordings of records, tapes and concerts. Applause between the songs is no silence, so set those marks by hand."],
    ["How do I cut an audiobook into pieces of 10 minutes?", "Choose “Every few minutes” and type 10. The last part is shorter if the length does not divide evenly. Short parts are easier to find again in a car or on an old player."],
    ["Can I name the parts?", "Yes. A name you type becomes the name of the file and its title. With names such as “01 Introduction”, the parts stay in order in every player."],
    ["Can I split without losing quality?", "With WAV and FLAC, yes. MP3 and M4A are saved again, about as well as they came, which you will hardly hear. So split a long MP3 only once, and keep the original. The parts play one after the other without anything missing between them."],
    ["How do I move a mark that is in the wrong place?", "Drag it. A double-click takes it away. You can also join a part with the next one in the list. Zoom in on the wave to see the exact place. Press play just before the mark to check it."],
    ["Can I save only some of the parts?", "Yes. Choose the parts you want in the list. The others are left out. This is the quickest way to get one song out of a concert, or one answer out of an interview."],
  ],
  related: ["trim-audio", "join-audio", "remove-silence", "song-details"],
} satisfies Guide;
