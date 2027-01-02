import type { Guide } from "../guide";

export default {
  title: "Waveform picture from audio, PNG or SVG",
  description: "Turn audio into a waveform image: bars, wave or line in your colors, as PNG or SVG with a clear background. Free, and nothing is uploaded.",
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
    ["Can the background be transparent?", "Yes. Leave “Transparent background” on, and put the wave over your own cover or video. Without it, choose a color that fits your cover or your website. Light waves look good on dark photos."],
    ["PNG or SVG, which should I take?", "PNG works everywhere. SVG stays sharp at any size, and its colors can be changed in a drawing program. For print on a poster or a shirt, SVG is best. For Instagram and YouTube, take PNG."],
    ["How do I show only a part of the song?", "Cut that part out with Trim audio first, and then make the picture from it. 10 to 30 seconds give a picture with clear bars. A whole song looks more like one solid block."],
    ["What can I use a waveform picture for?", "For podcast covers, posts about a new song, videos, or a printed gift with the wave of a voice or a favorite song. A heartbeat, a first word or a wedding song also makes a personal present. Add a name or a date with Photo editor."],
    ["Which size should I choose?", "“Square” for posts, “Story” for upright screens, and “Banner” or “Wide” for websites and videos. You can also type your own width and height, for example 1920 × 1080 for a video in Full HD."],
    ["Can the wave have two colors?", "Yes. Turn on “Two colors” and choose both. One then flows into the other. Two colors that are close to each other look calm, and strong contrasts stand out more."],
  ],
  related: ["trim-audio", "song-details", "convert-audio", "bpm-key"],
} satisfies Guide;
