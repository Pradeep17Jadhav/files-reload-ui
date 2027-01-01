import type { Guide } from "../guide";

export default {
  title: "Fade in and out for MP3 and more, free",
  how: "How to fade a song in and out",
  steps: [
    "Drop one or more sounds on the page.",
    "Set how many seconds the sound takes to come and to go.",
    "Listen to it, press “Add fades” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Fade", "Up to 30 seconds at each end"],
    ["Shapes", "Smooth, straight, slow start and fast start"],
  ],
  questions: [
    ["How do I add only a fade out?", "Set “Fade in” to 0. Only the end then gets softer."],
    ["How long should a fade be?", "1 or 2 seconds for speech or a clip, and 5 to 10 seconds for the end of a song."],
    ["Can one song fade into another?", "Yes, with Join audio. Set a crossfade there, and both songs overlap."],
  ],
  related: ["trim-audio", "join-audio", "change-volume", "mix-audio"],
} satisfies Guide;
