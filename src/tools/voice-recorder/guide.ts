import type { Guide } from "../guide";

export default {
  title: "Voice recorder online, save as MP3, free",
  how: "How to record your voice online",
  steps: [
    "Choose your microphone, press “Start recording” and allow the microphone.",
    "Speak. You can pause and go on at any time.",
    "Press “Stop”, listen to it and cut what you do not need.",
    "Press “Save recording” and download it.",
  ],
  facts: [
    ["Saves", "MP3, M4A, WAV, FLAC or OGG"],
    ["Helps with", "Less noise and echo, a count down, and an even loudness"],
    ["Works in", "Current browsers on phones and computers"],
  ],
  questions: [
    ["Where is my recording kept?", "Only in this tab until you save it. Nobody else can hear it, and it is gone if you close the page first."],
    ["Why does the recorder not hear me?", "Allow the microphone for this site in your browser, and check in your system that the right one is chosen."],
    ["How long can I record?", "There is no fixed limit. Long recordings need memory, so save in parts when you record for hours."],
    ["Does it record calls or the sound of the computer?", "No. It only records the microphone."],
  ],
  related: ["trim-audio", "remove-silence", "change-volume", "compress-audio"],
} satisfies Guide;
