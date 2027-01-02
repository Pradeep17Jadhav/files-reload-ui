import type { Guide } from "../guide";

export default {
  title: "Find BPM and key find tempo and key, free",
  description: "Find the BPM and key of a song online, with Camelot number and loudness. Check many songs at once and save a list. Free, and nothing is uploaded.",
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
    ["Why is the BPM half or double of what I expect?", "Many songs can be counted both ways. Press “Half” or “Double” to correct it. A slow song at 70 BPM and a fast one at 140 have beats in the same places. Choose the one you would tap with your foot."],
    ["What is the Camelot number for?", "DJs use it to find songs that fit together. Songs with the same number, or one next to it, mix well. For example, 8A fits with 7A, 9A and 8B. Mixed this way, the melodies of two songs do not clash."],
    ["Is the key always right?", "No. Songs that change key, or with mostly drums, can fool it. Check by ear when it matters. Play the chord of that key on a piano or a guitar along with the song. If it fits all the time, the key is right."],
    ["How do I find the BPM by hand?", "Press “Tap along” in time with the beat. Four taps are enough, and more make it exact. Tap to the drums and not to the singing. This also works for live recordings whose tempo changes a little."],
    ["Which tempo is usual for a kind of music?", "Hip-hop is often at 80 to 100 BPM, house at 120 to 130, and drum and bass near 170. Pop is mostly between 100 and 130 BPM. For running, many people choose songs between 150 and 180."],
    ["Can I check a whole folder of songs?", "Yes. Drop them together. You get a table with all values, which you can save as CSV and open in Excel. In Excel, DJs can sort the list by tempo or key to plan a set. Saved in the files, the values also show up in most DJ programs."],
  ],
  related: ["change-speed", "change-pitch", "song-details", "mix-audio"],
} satisfies Guide;
