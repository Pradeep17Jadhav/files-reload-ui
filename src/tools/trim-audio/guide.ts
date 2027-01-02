import type { Guide } from "../guide";

export default {
  title: "Trim audio and make ringtones, free",
  description: "Trim audio files online: cut MP3, WAV or M4A, remove parts, and make ringtones for iPhone or Android. Free, no sign-up, and nothing is uploaded.",
  how: "How to cut an MP3 or other audio",
  steps: [
    "Drop one or more sounds on the page.",
    "Drag over the part to keep, or press “Delete selection” and mark what should go.",
    "Listen to it, press “Save selection” and download the file.",
  ],
  facts: [
    ["Opens", "MP3, M4A, AAC, WAV, FLAC, OGG, WebM, MP4 and MOV"],
    ["Saves", "MP3, M4A, WAV, FLAC, OGG, or M4R for an iPhone"],
    ["Ringtone", "30 seconds at most"],
  ],
  questions: [
    ["How do I make an iPhone ringtone?", "Choose up to 30 seconds and turn on “iPhone ringtone”. You get an M4R file, which you add to your iPhone with a computer or with GarageBand. On a Mac or PC, drag the file onto your iPhone in Finder or iTunes. Then choose it under Sounds in the settings of the phone."],
    ["Can I cut out the middle of a song?", "Yes. Press “Delete selection” and drag over each part that should go. What is left is joined. This is good for a long solo, a cough or an advertisement in a recording. You can mark several parts before you save."],
    ["How do I cut at the exact place?", "Zoom in on the wave, or type the times, such as 1:23.5. “Snap to quiet moments” avoids a click at the cut. The keys I and O set the start and the end while the sound plays. Listen to the edges once before you save."],
    ["Does cutting lower the quality?", "Hardly. The sound is saved as well as it was in your file. WAV and FLAC lose nothing at all. An MP3 is saved at about the quality that it came with. So cut everything in one go, and not in many small rounds."],
    ["How do I make a ringtone for Android?", "Cut the part you like and save it as MP3. Copy it to your phone and choose it as the ringtone in the settings. 20 to 30 seconds are enough, and the best part of a song is usually the chorus. Use “Change volume” on it if the ringtone is too quiet."],
    ["Can I trim a WhatsApp voice message?", "Yes. Save the message as a file first, and then drop it here. You can keep the format or save it as MP3. This is how you take the silence or the background noise off the start and the end. You can also keep only the one sentence that matters."],
    ["Can I cut several files at once?", "Yes. Drop them together and set the part of each one. They can be downloaded as one ZIP. Each file has its own start and end, so songs and recordings of different lengths are no problem."],
  ],
  related: ["join-audio", "fade-audio", "split-audio", "remove-silence"],
} satisfies Guide;
