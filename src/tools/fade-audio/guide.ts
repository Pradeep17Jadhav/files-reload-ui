import type { Guide } from "../guide";

export default {
  title: "Fade in and out for MP3 and more, free",
  description: "Add a fade in or fade out to MP3, WAV and other audio files, up to 30 seconds, and hear it first. Free, no sign-up, and nothing is uploaded.",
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
    ["How do I add only a fade out?", "Set “Fade in” to 0. Only the end then gets softer. This is what most people need for a song that was cut off in the middle. For only a fade in, set the other one to 0."],
    ["How long should a fade be?", "1 or 2 seconds for speech or a clip, and 5 to 10 seconds for the end of a song. For a ringtone or an alarm, half a second at the start is less of a shock. Listen to the end with your eyes closed to judge it."],
    ["Can one song fade into another?", "Yes, with Join audio. Set a crossfade there, and both songs overlap. 2 to 4 seconds suit most songs. The result is one file, in which both songs overlap."],
    ["Which shape of fade should I choose?", "“Smooth” suits nearly everything. “Slow start” stays quiet for longer, and “Fast start” is loud sooner. The difference is easiest to hear in long fades of 5 seconds and more."],
    ["Does a fade make the file shorter?", "No. The length stays the same, and only the loudness at the ends changes. Use Trim audio to cut it. If the song should end earlier, trim it first and add the fade after that. This is the usual order."],
    ["Why does my clip click at the start or end?", "The sound was cut in the middle of a wave. A very short fade at each end takes the click away. 0.1 seconds are enough for that, and nobody hears it as a fade."],
  ],
  related: ["trim-audio", "join-audio", "change-volume", "mix-audio"],
} satisfies Guide;
