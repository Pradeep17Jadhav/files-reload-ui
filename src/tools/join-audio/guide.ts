import type { Guide } from "../guide";

export default {
  title: "Join audio MP3, WAV and more, free",
  how: "How to merge audio files into one",
  steps: [
    "Drop two or more sounds on the page.",
    "Drag the files into the order you want.",
    "Add a crossfade or a pause if you like, press “Join” and download one file.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more, also mixed"],
    ["Saves", "One MP3, M4A, WAV, FLAC or OGG file"],
    ["Between files", "A crossfade of up to 15 seconds, or a pause"],
  ],
  questions: [
    ["Can I join MP3 and WAV files?", "Yes. Different formats can be joined. The result has the format of the first file, unless you choose another."],
    ["How do I make songs flow into each other?", "Set a crossfade, for example 3 seconds. One song then fades out while the next one fades in."],
    ["One file is much louder than the other. What can I do?", "Turn on “Same loudness for all”, and every file is brought to the same level."],
  ],
  related: ["mix-audio", "trim-audio", "change-volume", "fade-audio"],
} satisfies Guide;
