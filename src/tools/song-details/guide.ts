import type { Guide } from "../guide";

export default {
  title: "Edit song details edit MP3 tags and cover",
  how: "How to edit MP3 tags and add a cover",
  steps: [
    "Drop one or more songs on the page.",
    "Type the title, artist and album, and add a cover picture.",
    "Press “Save details” and download the songs.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC and OGG"],
    ["You can change", "Title, artist, album, year, genre, track, cover, lyrics and more"],
    ["Sound", "Is not touched, so nothing is lost"],
  ],
  questions: [
    ["How do I add album art to an MP3?", "Open the song, press “Add a cover” and choose a picture. It is saved inside the MP3."],
    ["Can I fill in a whole album at once?", "Yes. Fill in one song and press “Use for all files”. Titles and track numbers stay as they are for each song."],
    ["Can it read the title from the file name?", "Yes. “Fill in from the file name” understands names such as “Artist - Title”."],
    ["Why does my player still show the old cover?", "Many players remember covers. Remove the song from the player and add it again, or start the player anew."],
    ["Can I remove all details from a song?", "Yes. Press “Remove all details” and save. The sound is not changed."],
    ["Which picture is good as a cover?", "A square JPG or PNG of 600 to 1500 pixels. Larger ones only make every song bigger."],
  ],
  related: ["convert-audio", "bpm-key", "split-audio", "trim-audio"],
} satisfies Guide;
