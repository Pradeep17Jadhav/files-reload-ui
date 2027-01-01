import type { Guide } from "../guide";

export default {
  title: "Remove silence from audio, free",
  how: "How to remove silence from audio",
  steps: [
    "Drop one or more recordings on the page. The pauses are found by themselves.",
    "Choose “Gentle”, “Normal” or “Tight”, or set the lengths yourself.",
    "Listen to it, press “Remove silence” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Normal", "Shortens pauses of more than 0.5 seconds to 0.2 seconds"],
    ["Level", "Found by itself, or set from -70 to -15 dB"],
  ],
  questions: [
    ["Will the speech sound rushed?", "A short pause is kept between sentences. Choose “Gentle”, or a longer “Pause to keep”, for a calmer talk."],
    ["Why are some pauses not found?", "There is probably noise in them, such as a fan. Turn off “Find the level by itself” and raise the threshold."],
    ["Are words cut off?", "Not with the usual settings. If a soft word disappears, lower the threshold a little."],
  ],
  related: ["trim-audio", "split-audio", "change-volume", "voice-recorder"],
} satisfies Guide;
