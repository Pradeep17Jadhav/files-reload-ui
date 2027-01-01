import type { Guide } from "../guide";

export default {
  title: "Mix audio voice over music, free",
  how: "How to add background music to a voice",
  steps: [
    "Drop your voice and your music on the page.",
    "Drag each track to where it should start, and set its volume.",
    "Turn on “Lower it while others play” for the music.",
    "Listen to it, press “Mix” and download one file.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more, two or more files"],
    ["For each track", "Volume, start, fades, repeat, mute and solo"],
    ["Saves", "One MP3, M4A, WAV, FLAC or OGG file"],
  ],
  questions: [
    ["How loud should music be under a voice?", "About 15 to 20 dB below the voice is a good start. Or let the tool lower it whenever somebody speaks."],
    ["What if the music is shorter than the voice?", "Turn on “Repeat until the others end” for the music."],
    ["What is the difference to Join audio?", "Here the sounds play at the same time. Join audio puts them one after the other."],
    ["How do I put music under a podcast or video voice-over?", "Drop both, drag the music to its start, and turn on “Lower it while others play”. The music goes down when someone speaks."],
    ["Can I mix more than two tracks?", "Yes. Add as many as your device can hold in memory. Each track has its own volume, start and fades."],
    ["May I use any song as background music?", "For yourself, usually. To publish it, you need the right to do so, or music with a license that allows it."],
  ],
  related: ["join-audio", "change-volume", "voice-recorder", "fade-audio"],
} satisfies Guide;
