import type { Guide } from "../guide";

export default {
  title: "Remove silence from audio, free",
  description: "Remove silence and long pauses from recordings, podcasts and lectures automatically. Choose how tight it gets. Free, and nothing is uploaded.",
  how: "How to remove silence from audio",
  steps: [
    "Drop one or more recordings on the page. The pauses are found by themselves.",
    "Choose “Gentle”, “Normal” or “Tight”, or set the lengths yourself.",
    "Listen to it, press “Remove silence” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, WAV, FLAC, OGG and more"],
    ["Normal", "Shortens pauses of more than 0.5 seconds to 0.2 seconds"],
    ["Level", "Found by itself, or set from -70 to -15 dB"],
  ],
  questions: [
    ["Will the speech sound rushed?", "A short pause is kept between sentences. Choose “Gentle”, or a longer “Pause to keep”, for a calmer talk. “Tight” is for fast videos, and “Normal” suits most podcasts. You can hear the result before you save it."],
    ["Why are some pauses not found?", "There is probably noise in them, such as a fan. Turn off “Find the level by itself” and raise the threshold. The level should be just above the noise and well below the voice. Everything that counts as silence is then shown in the wave."],
    ["Are words cut off?", "Not with the usual settings. If a soft word disappears, lower the threshold a little. Breaths and the ends of words are soft, and those are what you hear first when too much is cut."],
    ["How much shorter will my recording be?", "It is shown before you save, as the number of pauses and the time that is removed. It depends on how many breaks the speaker makes. “Gentle” takes away the least, and “Tight” the most. Choose the one that brings your recording below a time limit, for example for a contest or a reel."],
    ["Is it useful for lectures and podcasts?", "Yes. Long breaks while someone thinks or looks for a page are shortened, and the words stay as they are. Words such as “um” stay, since they are not silent. Cut those out with Trim audio."],
    ["Can I use it for music?", "Better not. Quiet parts belong to a song. To cut only the empty start and end, use Trim audio. The pauses between notes give a song its beat, and cutting them would bring it out of time."],
  ],
  related: ["trim-audio", "split-audio", "change-volume", "voice-recorder"],
} satisfies Guide;
