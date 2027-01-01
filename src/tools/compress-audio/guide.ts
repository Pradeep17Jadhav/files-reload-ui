import type { Guide } from "../guide";

export default {
  title: "Compress audio and make MP3 smaller, free",
  how: "How to make an audio file smaller",
  steps: [
    "Drop one or more sounds on the page.",
    "Choose “Music”, “Voice” or a quality, or press “To a file size” and pick a limit.",
    "Press “Compress”, listen to the result and download it.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Saves", "MP3, M4A or OGG"],
    ["Common limits", "500 KB to 25 MB, or your own"],
  ],
  questions: [
    ["How do I get an audio file below 16 MB or 25 MB?", "Press “To a file size” and choose the limit. The best quality that fits is found for you."],
    ["Which quality is good enough for speech?", "64 kbit/s in mono, which is what “Voice” sets. An hour is then about 29 MB."],
    ["Why is a choice greyed out?", "It would make your file as large as before or larger, so it is left out."],
    ["How much smaller does a WAV get?", "A lot. At 128 kbit/s, it is about a tenth of its size."],
    ["Will I hear a difference?", "At 128 kbit/s and more, hardly. At 64 and less, music sounds dull, while speech can still be understood well."],
    ["MP3, M4A or OGG, which is smallest?", "At the same bitrate all are about the same size. M4A and OGG sound a little better at low bitrates, and MP3 plays on everything."],
    ["How do I make a voice recording small enough to send?", "Choose “Voice”. It uses one channel and 64 kbit/s, so 10 minutes take about 5 MB."],
  ],
  related: ["convert-audio", "stereo-to-mono", "trim-audio", "remove-silence"],
} satisfies Guide;
