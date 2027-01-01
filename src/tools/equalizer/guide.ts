import type { Guide } from "../guide";

export default {
  title: "Equalizer and bass boost for MP3, free",
  how: "How to boost the bass of a song",
  steps: [
    "Drop one or more sounds on the page.",
    "Press a preset such as “Bass boost” or “Clear voice”, or move the ten bands.",
    "Compare original and result, press “Apply equalizer” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Bands", "Ten, each from -12 to +12 dB"],
    ["Presets", "Seven ready ones, and your own"],
  ],
  questions: [
    ["How do I make a voice easier to understand?", "Press “Clear voice”. It lowers the rumble and lifts the range in which speech is clear."],
    ["Why does my song crackle with a lot of bass?", "Small speakers cannot play strong bass. Use less of it, and check with headphones."],
    ["Can I keep my own setting?", "Yes. Give it a name and press “Save preset”. It stays in this browser, and can be used for the next song."],
  ],
  related: ["change-volume", "compress-audio", "change-pitch", "convert-audio"],
} satisfies Guide;
