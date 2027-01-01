import type { Guide } from "../guide";

export default {
  title: "Waveform picture from audio, PNG or SVG",
  how: "How to make a waveform image from audio",
  steps: [
    "Drop one or more sounds on the page.",
    "Choose a style, the colors and a size.",
    "Press “Save picture” and download it as PNG or SVG.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Styles", "Round bars, bars, wave and line"],
    ["Size", "Up to 8000 × 8000 pixels"],
  ],
  questions: [
    ["Can the background be transparent?", "Yes. Leave “Transparent background” on, and put the wave over your own cover or video."],
    ["PNG or SVG, which should I take?", "PNG works everywhere. SVG stays sharp at any size, and its colors can be changed in a drawing program."],
    ["How do I show only a part of the song?", "Cut that part out with Trim audio first, and then make the picture from it."],
    ["What can I use a waveform picture for?", "For podcast covers, posts about a new song, videos, or a printed gift with the wave of a voice or a favorite song."],
    ["Which size should I choose?", "“Square” for posts, “Story” for upright screens, and “Banner” or “Wide” for websites and videos."],
    ["Can the wave have two colors?", "Yes. Turn on “Two colors” and choose both. One then flows into the other."],
  ],
  related: ["trim-audio", "song-details", "convert-audio", "bpm-key"],
} satisfies Guide;
