import type { Guide } from "../guide";

export default {
  title: "Change speed of audio with the same pitch",
  description: "Change the speed of audio from 0.25x to 4x with or without the pitch, or match a BPM. Slow down songs to practice. Free, and nothing is uploaded.",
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
    ["How do I slow down a song without changing its pitch?", "Leave “Keep the pitch” on and choose a speed below 1, such as 0.75×. This is good for practice. Go up in small steps, such as 0.75×, 0.85× and then 1×, when you learn a solo or a language."],
    ["How do I make a slowed or nightcore version?", "Turn off “Keep the pitch”. The voice then gets deeper when it is slower, and higher when it is faster, as with a tape. For slowed songs, 0.8× to 0.9× is usual, and for nightcore about 1.2× to 1.3×. Echo has to be added in another program."],
    ["How do I change a song from 120 to 128 BPM?", "The beat is found by itself. Type 128 as “BPM wanted”, and the right speed is set. DJs use this to bring two songs to the same beat. If the found number is half or double, correct it under “BPM now”."],
    ["How do I listen to a lecture or audiobook faster?", "Choose 1.25× or 1.5× and leave “Keep the pitch” on. The voice stays natural and takes less time. Lectures with slow speakers can even be clear at 1.75×. The new file plays at this speed in every player, also in a car."],
    ["Does changing the speed lower the quality?", "Small changes are hardly heard. Below about 0.5× or above 2×, music can sound a little watery. Speech can take more than music. If it has to sound exactly right, turn off “Keep the pitch”, since that changes the sound the least."],
    ["How long will my file be?", "The length before and after is shown. At 1.5×, an hour becomes 40 minutes. You can also type the length you want, for example to fit a talk of 11 minutes into 10."],
  ],
  related: ["change-pitch", "bpm-key", "trim-audio", "reverse-audio"],
} satisfies Guide;
