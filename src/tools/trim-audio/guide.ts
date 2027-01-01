import type { Guide } from "../guide";

export default {
  title: "Trim audio and make ringtones, free",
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
    ["How do I make an iPhone ringtone?", "Choose up to 30 seconds and turn on “iPhone ringtone”. You get an M4R file, which you add to your iPhone with a computer or with GarageBand."],
    ["Can I cut out the middle of a song?", "Yes. Press “Delete selection” and drag over each part that should go. What is left is joined."],
    ["How do I cut at the exact place?", "Zoom in on the wave, or type the times, such as 1:23.5. “Snap to quiet moments” avoids a click at the cut."],
    ["Does cutting lower the quality?", "Hardly. The sound is saved as well as it was in your file. WAV and FLAC lose nothing at all."],
    ["How do I make a ringtone for Android?", "Cut the part you like and save it as MP3. Copy it to your phone and choose it as the ringtone in the settings."],
    ["Can I trim a WhatsApp voice message?", "Yes. Save the message as a file first, and then drop it here. You can keep the format or save it as MP3."],
    ["Can I cut several files at once?", "Yes. Drop them together and set the part of each one. They can be downloaded as one ZIP."],
  ],
  related: ["join-audio", "fade-audio", "split-audio", "remove-silence"],
} satisfies Guide;
