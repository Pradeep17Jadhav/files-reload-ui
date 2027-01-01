import type { Guide } from "../guide";

export default {
  title: "Find BPM and key find tempo and key, free",
  how: "How to find the BPM and key of a song",
  steps: [
    "Drop one or more songs on the page. Each one is listened to on your device.",
    "Read its BPM, key and Camelot number. Tap along if the beat sounds different to you.",
    "Save BPM and key in the files, or download a list as CSV.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Finds", "BPM, key, Camelot, loudness, highest peak and length"],
    ["Saves", "The values inside the songs, or a CSV table"],
  ],
  questions: [
    ["Why is the BPM half or double of what I expect?", "Many songs can be counted both ways. Press “Half” or “Double” to correct it."],
    ["What is the Camelot number for?", "DJs use it to find songs that fit together. Songs with the same number, or one next to it, mix well."],
    ["Is the key always right?", "No. Songs that change key, or with mostly drums, can fool it. Check by ear when it matters."],
    ["How do I find the BPM by hand?", "Press “Tap along” in time with the beat. Four taps are enough, and more make it exact."],
    ["Which tempo is usual for a kind of music?", "Hip-hop is often at 80 to 100 BPM, house at 120 to 130, and drum and bass near 170."],
    ["Can I check a whole folder of songs?", "Yes. Drop them together. You get a table with all values, which you can save as CSV and open in Excel."],
  ],
  related: ["change-speed", "change-pitch", "song-details", "mix-audio"],
} satisfies Guide;
