import type { Guide } from "../guide";

export default {
  title: "Stereo to mono and swap channels, free",
  description: "Convert stereo to mono, fix sound that plays in one ear only, or swap left and right. For MP3, WAV and more. Free, and nothing is uploaded.",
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
    ["My recording plays only in one ear. How do I fix it?", "Choose “Mono”, and use only the side that has the sound. It then plays in both ears. This happens when a microphone was plugged into only one side of a recorder or camera. Choose “Only the left one” or “Only the right one”."],
    ["Does mono make the file smaller?", "Often, since one channel needs less than two. For speech, you hear no difference. An MP3 gets smaller if its bitrate goes down too, and a WAV becomes half as large. Music with a wide sound loses its space."],
    ["Does “Stereo, from mono” make real stereo?", "No. Both sides play the same. Some programs need two channels, and this is for those. Real stereo needs two microphones, or instruments that were placed left and right when the song was mixed."],
    ["When should I use mono?", "For speech, for phone systems, and for loudspeakers in a large room, where not everyone hears both sides. It also helps people who hear with one ear only, since they then miss nothing. Many audiobooks and radio plays for phones are in mono."],
    ["What does “Left and right swapped” do?", "It puts the left side on the right and the other way around. This helps when a recording does not match its video. Turn your headphones around to check whether this is the problem."],
    ["Why does my music sound thinner in mono?", "Some effects are made of differences between both sides, and they cancel each other out when mixed. Using only one side can sound better then. Try both ways and compare them. Old recordings often have all the singing on one side."],
  ],
  related: ["compress-audio", "convert-audio", "change-volume", "mix-audio"],
} satisfies Guide;
