import type { Guide } from "../guide";

export default {
  title: "Stereo to mono and swap channels, free",
  how: "How to convert stereo to mono",
  steps: [
    "Drop one or more sounds on the page.",
    "Choose “Mono”, and both channels or only one of them.",
    "Press the button to convert, and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Makes", "Mono, stereo from mono, or left and right swapped"],
    ["Uses", "Both channels, or only the left or the right one"],
  ],
  questions: [
    ["My recording plays only in one ear. How do I fix it?", "Choose “Mono”, and use only the side that has the sound. It then plays in both ears."],
    ["Does mono make the file smaller?", "Often, since one channel needs less than two. For speech, you hear no difference."],
    ["Does “Stereo, from mono” make real stereo?", "No. Both sides play the same. Some programs need two channels, and this is for those."],
    ["When should I use mono?", "For speech, for phone systems, and for loudspeakers in a large room, where not everyone hears both sides."],
    ["What does “Left and right swapped” do?", "It puts the left side on the right and the other way around. This helps when a recording does not match its video."],
    ["Why does my music sound thinner in mono?", "Some effects are made of differences between both sides, and they cancel each other out when mixed. Using only one side can sound better then."],
  ],
  related: ["compress-audio", "convert-audio", "change-volume", "mix-audio"],
} satisfies Guide;
