import type { Guide } from "../guide";

export default {
  title: "Change speed of audio with the same pitch",
  how: "How to slow down or speed up audio",
  steps: [
    "Drop one or more sounds on the page.",
    "Press a common speed, move the slider, or type the new length.",
    "Listen to it, press “Change speed” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Speed", "0.25× to 4×"],
    ["Also by", "New length, or BPM"],
  ],
  questions: [
    ["How do I slow down a song without changing its pitch?", "Leave “Keep the pitch” on and choose a speed below 1, such as 0.75×. This is good for practice."],
    ["How do I make a slowed or nightcore version?", "Turn off “Keep the pitch”. The voice then gets deeper when it is slower, and higher when it is faster, as with a tape."],
    ["How do I change a song from 120 to 128 BPM?", "The beat is found by itself. Type 128 as “BPM wanted”, and the right speed is set."],
  ],
  related: ["change-pitch", "bpm-key", "trim-audio", "reverse-audio"],
} satisfies Guide;
