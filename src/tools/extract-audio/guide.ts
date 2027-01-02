import type { Guide } from "../guide";

export default {
  title: "Extract audio from video MP4 to MP3, free",
  description: "Extract audio from MP4, MOV or WebM video and save it as MP3, M4A or WAV. Free MP4 to MP3 converter, no sign-up, and no video is uploaded.",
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
    ["How do I convert MP4 to MP3?", "Drop the video here, keep MP3 as the format and press “Extract audio”. The picture is left out, so the file gets much smaller. This is good for lectures, concerts and interviews that you only want to hear."],
    ["Is my video uploaded?", "No. Even a large video stays on your device, so there is no waiting for an upload. The work is done by your own computer or phone. Private videos stay private."],
    ["Can I get the sound of a YouTube video?", "Not from a link. This tool only opens video files that you have on your device, and that you may use. For your own videos on YouTube, download the file in YouTube Studio first and open it here."],
    ["Why does it say that there is no sound?", "The video may be silent, or its sound is in a format that your browser cannot read. Another browser may help. You can check it by playing the video in your browser. If there is sound there, please try the tool in Chrome or Edge."],
    ["Which format should I choose for the sound?", "MP3 plays everywhere. Choose WAV for editing, or “Keep the original sound” if you want it exactly as it is in the video. The original sound is usually AAC and has no further loss. MP3 is the safe choice for old players and cars."],
    ["Can I take only a part of the sound?", "Yes. Set the start and the end before you press “Extract audio”. This gives you one song of a concert or one quote of a talk, without a second tool."],
    ["Can I get the sound from several videos at once?", "Yes. Drop them together, and download the sounds as one ZIP. They all get the same format. Each file keeps the name of its video."],
  ],
  related: ["convert-audio", "trim-audio", "trim-video", "mute-video"],
} satisfies Guide;
