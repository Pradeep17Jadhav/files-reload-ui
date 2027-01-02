import type { Guide } from "../guide";

export default {
  title: "Compress audio and make MP3 smaller, free",
  description: "Compress MP3, WAV and M4A files to a smaller size, such as 1 MB, 10 MB or 25 MB, for email and chat. Free, no sign-up, no upload.",
  how: "How to make an audio file smaller",
  steps: [
    "Drop one or more sounds on the page.",
    "Choose “Music”, “Voice” or a quality, or press “To a file size” and pick a limit.",
    "Press “Compress”, listen to the result and download it.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Saves", "MP3, M4A or OGG"],
    ["Common limits", "500 KB to 25 MB, or your own"],
  ],
  questions: [
    ["How do I get an audio file below 16 MB or 25 MB?", "Press “To a file size” and choose the limit. The best quality that fits is found for you. Many email services take 25 MB at most, and apps and forms often less. Long recordings may come out in mono or with less treble."],
    ["Which quality is good enough for speech?", "64 kbit/s in mono, which is what “Voice” sets. An hour is then about 29 MB. This is fine for lectures, meetings and audiobooks. Music should stay at 128 kbit/s or more."],
    ["Why is a choice greyed out?", "It would make your file as large as before or larger, so it is left out. Pick a lower quality, or one of the limits in MB. A sound that was compressed strongly before cannot shrink much more."],
    ["How much smaller does a WAV get?", "A lot. At 128 kbit/s, it is about a tenth of its size. WAV keeps every sample, about 10 MB for each minute in stereo. As MP3, the same minute needs about 1 MB."],
    ["Will I hear a difference?", "At 128 kbit/s and more, hardly. At 64 and less, music sounds dull, while speech can still be understood well. Try it with a short part that has cymbals or an “s” in it, since those suffer first. Your original file is not changed."],
    ["MP3, M4A or OGG, which is smallest?", "At the same bitrate all are about the same size. M4A and OGG sound a little better at low bitrates, and MP3 plays on everything. For a phone or a chat, take MP3 to be safe. If everybody uses a current device, M4A is a good choice at 96 kbit/s and less."],
    ["How do I make a voice recording small enough to send?", "Choose “Voice”. It uses one channel and 64 kbit/s, so 10 minutes take about 5 MB. Remove silence can make a long recording shorter still, before you compress it."],
  ],
  related: ["convert-audio", "stereo-to-mono", "trim-audio", "remove-silence"],
} satisfies Guide;
