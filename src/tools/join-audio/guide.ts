import type { Guide } from "../guide";

export default {
  title: "Join audio MP3, WAV and more, free",
  description: "Join MP3, WAV, M4A and other audio files into one. Set the order, a crossfade or a pause. Free, no sign-up, and no sound is uploaded.",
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
    ["Can I join MP3 and WAV files?", "Yes. Different formats can be joined. The result has the format of the first file, unless you choose another. This helps when parts of a recording come from a phone and a computer. Nothing has to be converted before."],
    ["How do I make songs flow into each other?", "Set a crossfade, for example 3 seconds. One song then fades out while the next one fades in. 1 to 3 seconds suit spoken parts, and 5 to 10 seconds suit music for a party. Each place can have a crossfade of its own."],
    ["One file is much louder than the other. What can I do?", "Turn on “Same loudness for all”, and every file is brought to the same level. This is often needed when guests of a podcast recorded themselves. Nobody then has to reach for the volume between two parts."],
    ["Is there a limit on how many files I can join?", "No fixed one, but the whole length counts. An hour of sound is fine on a computer, and can be too much for a phone. For a long mix on a phone, join a few files at a time."],
    ["Can I use only a part of a file?", "Yes. Choose the file and set the part to use. The other files stay whole. This saves a step when a voice message has a long silence at the start."],
    ["How do I leave a pause between two recordings?", "Set “Pause between” to the seconds you want. You can also set it for one place only. Half a second to 2 seconds sound natural between chapters. For speech right after music, a pause is better than a crossfade."],
  ],
  related: ["mix-audio", "trim-audio", "change-volume", "fade-audio"],
} satisfies Guide;
