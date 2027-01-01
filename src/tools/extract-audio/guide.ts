import type { Guide } from "../guide";

export default {
  title: "Extract audio from video MP4 to MP3, free",
  how: "How to extract audio from a video",
  steps: [
    "Drop one or more videos on the page.",
    "Choose a format such as MP3, and a part if you do not need all of it.",
    "Press “Extract audio” and download the sound.",
  ],
  facts: [
    ["Opens", "MP4, MOV and WebM"],
    ["Saves", "MP3, M4A, WAV, FLAC or OGG"],
    ["Longest video", "30 minutes, or 10 on a phone. From a longer one, the sound is saved as it is"],
    ["Without any loss", "The original sound as M4A, where the video has AAC"],
  ],
  questions: [
    ["How do I convert MP4 to MP3?", "Drop the video here, keep MP3 as the format and press “Extract audio”."],
    ["Is my video uploaded?", "No. Even a large video stays on your device, so there is no waiting for an upload."],
    ["Can I get the sound of a YouTube video?", "Not from a link. This tool only opens video files that you have on your device, and that you may use."],
    ["Why does it say that there is no sound?", "The video may be silent, or its sound is in a format that your browser cannot read. Another browser may help."],
  ],
  related: ["convert-audio", "trim-audio", "trim-video", "mute-video"],
} satisfies Guide;
