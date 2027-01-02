import type { Guide } from "../guide";

export default {
  title: "Equalizer and bass boost for MP3, free",
  description: "Online equalizer for MP3 and more: boost bass, lift treble or make a voice clearer with ten bands and presets. Free, and nothing is uploaded.",
  how: "How to boost the bass of a song",
  steps: [
    "Drop one or more sounds on the page.",
    "Press a preset such as “Bass boost” or “Clear voice”, or move the ten bands.",
    "Compare original and result, press “Apply equalizer” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Bands", "Ten, each from -12 to +12 dB"],
    ["Presets", "Seven ready ones, and your own"],
  ],
  questions: [
    ["How do I make a voice easier to understand?", "Press “Clear voice”. It lowers the rumble and lifts the range in which speech is clear. It helps with recordings from a phone that lay on a table, or in a room with much echo. Raise the volume only after that."],
    ["Why does my song crackle with a lot of bass?", "Small speakers cannot play strong bass. Use less of it, and check with headphones. The sound is also turned down a little where it would be too loud. For a car or a party, 3 to 6 dB more bass is usually enough."],
    ["Can I keep my own setting?", "Yes. Give it a name and press “Save preset”. It stays in this browser, and can be used for the next song. This is useful if your headphones always need the same correction, or for all episodes of a podcast."],
    ["What do the ten bands mean?", "Each one is a range of tones, from deep bass on the left to the highest sounds on the right. Moving it up makes that range louder. Voices are mostly between 250 and 4000 hertz, and an “s” is near 8000. A double-click sets a band back to 0."],
    ["Which bands should I raise for more bass?", "Those at 64 and 125 hertz. Start with 3 to 6 dB, since more quickly sounds muddy. The lowest band at 32 hertz is felt more than heard, and small speakers cannot play it at all."],
    ["Can I use the same setting for many songs?", "Yes. Drop them together, and the setting is used for all. You can download them as a ZIP. Songs from different albums may need different settings, so listen to a few of them first."],
  ],
  related: ["change-volume", "compress-audio", "change-pitch", "convert-audio"],
} satisfies Guide;
