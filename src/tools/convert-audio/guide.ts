import type { Guide } from "../guide";

export default {
  title: "Convert audio to MP3, WAV or M4A, free",
  how: "How to convert audio to MP3",
  steps: [
    "Drop one or more sounds on the page.",
    "Choose a format and, if you like, the quality.",
    "Press “Convert” and download the files.",
  ],
  facts: [
    ["Opens", "MP3, M4A, AAC, WAV, FLAC, OGG, WebM, MP4 and MOV"],
    ["Saves", "MP3, M4A, WAV, FLAC and OGG"],
    ["Advanced", "Sample rate, mono or stereo, and 16 or 24 bits"],
  ],
  questions: [
    ["How do I turn a WhatsApp voice message into MP3?", "Save the message as a file, which is mostly OGG or Opus, and drop it here with MP3 as the format."],
    ["Does a WAV made from an MP3 sound better?", "No. What the MP3 left out does not come back. It only makes the file larger, which some programs need."],
    ["Why can I not choose M4A?", "Firefox cannot write it. Use Chrome, Edge or Safari for M4A, or choose MP3."],
    ["Are the title and cover kept?", "Yes, where the new format has room for them. You can change them with Song details."],
    ["Which format is best?", "MP3 for playing everywhere, WAV for editing, and FLAC to keep everything in a smaller file than WAV."],
    ["How do I convert M4A or a voice memo from an iPhone to MP3?", "Drop the file here, keep MP3 as the format and press “Convert”. Several memos can be done in one go."],
    ["Which quality should I choose for MP3?", "192 kbit/s sounds good for music, and 128 is fine for most ears. For speech, less is enough."],
  ],
  related: ["compress-audio", "extract-audio", "trim-audio", "song-details"],
} satisfies Guide;
