import type { Guide } from "../guide";

export default {
  title: "Reverse audio play sound backwards, free",
  how: "How to reverse audio",
  steps: [
    "Drop one or more sounds on the page.",
    "Reverse all of it, or press “Only a part” and drag over that part.",
    "Listen to it, press “Reverse” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Saves", "The same format, or another"],
    ["Length", "Stays the same"],
  ],
  questions: [
    ["Can I reverse only one word?", "Yes. Press “Only a part” and drag over the word. Zoom in to find its edges."],
    ["What is a reversed sound good for?", "For effects, such as a cymbal that swells up before a beat, or for hearing what a phrase sounds like backwards."],
    ["How do I turn it back?", "Reverse the file once more, or use your original, which is not changed."],
    ["Can I find hidden messages in a song with this?", "You can play any song backwards and listen. Most words that people hear that way are chance, and not put there."],
    ["Can I reverse the sound of a video?", "Take the sound out with Extract audio from video first, and then reverse that file."],
    ["Does reversing lower the quality?", "WAV and FLAC lose nothing. MP3 and the like are saved again, about as well as they came."],
  ],
  related: ["change-speed", "change-pitch", "trim-audio", "mix-audio"],
} satisfies Guide;
