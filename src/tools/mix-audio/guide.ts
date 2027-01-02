import type { Guide } from "../guide";

export default {
  title: "Mix audio voice over music, free",
  description: "Mix audio files online: put music under a voice, overlay sounds, and set volume, start and fades for each track. Free, no sign-up, no upload.",
  how: "How to add background music to a voice",
  steps: [
    "Drop your voice and your music on the page.",
    "Drag each track to where it should start, and set its volume.",
    "Turn on “Lower it while others play” for the music.",
    "Listen to it, press “Mix” and download one file.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more, two or more files"],
    ["For each track", "Volume, start, fades, repeat, mute and solo"],
    ["Saves", "One MP3, M4A, WAV, FLAC or OGG file"],
  ],
  questions: [
    ["How loud should music be under a voice?", "About 15 to 20 dB below the voice is a good start. Or let the tool lower it whenever somebody speaks. Music without singing disturbs speech the least. Listen with headphones and with the speaker of a phone, since both sound very different."],
    ["What if the music is shorter than the voice?", "Turn on “Repeat until the others end” for the music. The loop starts again without a gap. A short fade out at the end keeps it from stopping too suddenly."],
    ["What is the difference to Join audio?", "Here the sounds play at the same time. Join audio puts them one after the other. So for an intro and then a talk, join them. For a talk with quiet music behind it, mix them."],
    ["How do I put music under a podcast or video voice-over?", "Drop both, drag the music to its start, and turn on “Lower it while others play”. The music goes down when someone speaks. Let the music play alone for a few seconds first, and bring it up again at the end. Save as WAV if the result goes into a video program."],
    ["Can I mix more than two tracks?", "Yes. Add as many as your device can hold in memory. Each track has its own volume, start and fades. You can mute single tracks or listen to only one of them while you set the volume."],
    ["May I use any song as background music?", "For yourself, usually. To publish it, you need the right to do so, or music with a license that allows it. Look for music under Creative Commons, or in the audio library of YouTube. Many licenses ask you to name the artist."],
  ],
  related: ["join-audio", "change-volume", "voice-recorder", "fade-audio"],
} satisfies Guide;
