import type { Guide } from "../guide";

export default {
  title: "Change pitch of a song or voice, free",
  how: "How to change the key of a song",
  steps: [
    "Drop one or more sounds on the page.",
    "Go up or down by semitones, and use fine tuning if you need it.",
    "Listen to it, press “Change pitch” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Pitch", "24 semitones up or down, and fine tuning in cents"],
    ["Length", "Stays the same"],
  ],
  questions: [
    ["How many semitones do I need?", "One semitone is one key on a piano. From C to D are 2, and a whole octave is 12. The old and the new key are shown if a key was found."],
    ["How do I make a voice sound deeper?", "Go down by 2 to 4 semitones. With “Keep voices natural”, it still sounds like a person and not like a slow tape."],
    ["Can I make a song easier to sing?", "Yes. If it is too high for you, go down a few semitones and practice with the new file."],
    ["Does the song get faster when the pitch goes up?", "No. The length and the beat stay the same. To change both, use Change speed without “Keep the pitch”."],
    ["How far can I go before it sounds wrong?", "Up to about 3 semitones sounds natural in most songs. Larger steps are heard as an effect."],
    ["How do I match a song to my guitar or a capo?", "Each fret is one semitone. With a capo on the second fret, go up by 2 to match your chords."],
  ],
  related: ["change-speed", "bpm-key", "voice-recorder", "equalizer"],
} satisfies Guide;
