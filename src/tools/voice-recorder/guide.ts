import type { Guide } from "../guide";

export default {
  title: "Voice recorder online, save as MP3, free",
  description: "Record your voice online and save it as MP3, WAV or M4A. Reduce noise, pause, trim and play it back. Free, no app, and nothing is uploaded.",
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
    ["Where is my recording kept?", "Only in this tab until you save it. Nobody else can hear it, and it is gone if you close the page first. No account and no cloud is involved. So save it before you close the page or open another one."],
    ["Why does the recorder not hear me?", "Allow the microphone for this site in your browser, and check in your system that the right one is chosen. In most browsers, you find this setting beside the address of the page. Also close other programs that use the microphone, such as a video call."],
    ["How long can I record?", "There is no fixed limit. Long recordings need memory, so save in parts when you record for hours. An hour is fine on a computer. On a phone, keep the screen on, since some phones stop the recording when it goes dark."],
    ["Does it record calls or the sound of the computer?", "No. It only records the microphone. To record what you see and hear on your computer, use Screen recorder. Ask everybody before you record a talk."],
    ["Which format should I choose for my recording?", "MP3 for sending, as it plays everywhere. WAV if you want to edit it further. M4A is a little smaller at the same quality, and is not offered in Firefox. For notes to yourself, one channel is enough."],
    ["How do I get a clear recording?", "Go to a quiet room with soft things in it, stay about a hand away from the microphone, and watch that the level is not too loud. “Reduce noise and echo” helps in a normal room. For music, turn it off, since it can take away soft notes."],
    ["Can I cut mistakes out after recording?", "You can take away the start and the end here. For the middle, save the recording and open it in Trim audio. If you only made a small mistake, pause, say the sentence again, and cut out the first try in Trim audio later."],
  ],
  related: ["trim-audio", "remove-silence", "change-volume", "compress-audio"],
} satisfies Guide;
