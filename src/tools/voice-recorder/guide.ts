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
    ["Which format should I choose for my recording?", "MP3 for sending, as it plays everywhere. WAV if you want to edit it further."],
    ["How do I get a clear recording?", "Go to a quiet room with soft things in it, stay about a hand away from the microphone, and watch that the level is not too loud."],
    ["Can I cut mistakes out after recording?", "You can take away the start and the end here. For the middle, save the recording and open it in Trim audio."],
  ],
  related: ["trim-audio", "remove-silence", "change-volume", "compress-audio"],
} satisfies Guide;
