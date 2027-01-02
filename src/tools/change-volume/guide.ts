import type { Guide } from "../guide";

export default {
  title: "Change volume of MP3 and more, free",
  description: "Make MP3 and other audio files louder or quieter, or normalize loudness in LUFS for podcasts and music. Free, no sign-up, and nothing is uploaded.",
  how: "How to make an audio file louder",
  steps: [
    "Drop one or more sounds on the page.",
    "Make it louder or quieter in dB, or choose “Normalize loudness”.",
    "Compare original and result, press “Change volume” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Volume", "30 dB down to 30 dB up"],
    ["Loudness targets", "-14 LUFS for music apps, -16 for podcasts, -23 for TV and radio"],
  ],
  questions: [
    ["How do I make an MP3 louder without distortion?", "Use “As loud as possible”. It raises the sound until its highest peak is just below the limit, and squeezes nothing. If the song is still too quiet, one single loud moment may be in the way. “Normalize loudness” holds such moments down and lifts the rest."],
    ["How do I give many songs the same loudness?", "Drop them all and choose “Normalize loudness”. Each one is brought to the same target. This is helpful for a playlist, an album from different sources or the episodes of a podcast. You can hear the difference before you save."],
    ["How much is 6 dB?", "The wave gets twice as high. To most ears, a sound is twice as loud at about 10 dB more. A change of 1 dB can hardly be heard, and 3 dB is clear. Going up by more than 10 dB also lifts the noise of a quiet recording."],
    ["What does LUFS mean?", "It is a measure of how loud a sound seems over its whole length. Music and podcast apps use it to play everything equally loud. Spotify and YouTube aim at about -14 LUFS, and podcasts often at -16. Louder files are simply turned down there."],
    ["Why does it not get louder any more?", "The loudest moments have reached the limit. More volume would only hold them down, and the sound would become flat. At that point, a music program with a compressor can do more. For speech, Equalizer with “Clear voice” often helps more than volume."],
    ["Can I make a recording quieter?", "Yes. Move the volume below 0 dB. 10 dB less sounds about half as loud. This is useful for music under a talk, or for one song that is louder than all the others."],
  ],
  related: ["equalizer", "compress-audio", "fade-audio", "join-audio"],
} satisfies Guide;
