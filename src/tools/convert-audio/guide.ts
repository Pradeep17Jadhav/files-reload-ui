import type { Guide } from "../guide";

export default {
  title: "Convert audio to MP3, WAV or M4A, free",
  description: "Convert audio files to MP3, WAV, M4A, FLAC or OGG online. Works for voice messages and voice memos too. Free, no sign-up, and nothing is uploaded.",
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
    ["How do I turn a WhatsApp voice message into MP3?", "Save the message as a file, which is mostly OGG or Opus, and drop it here with MP3 as the format. In WhatsApp, hold the message and choose to share or save it. As MP3, it can be played in every program and sent by email."],
    ["Does a WAV made from an MP3 sound better?", "No. What the MP3 left out does not come back. It only makes the file larger, which some programs need. Convert to WAV when a program for music or video does not take MP3. To keep real quality, start from the original recording."],
    ["Why can I not choose M4A?", "Firefox cannot write it. Use Chrome, Edge or Safari for M4A, or choose MP3. M4A is mostly needed for Apple devices, and those play MP3 as well."],
    ["Are the title and cover kept?", "Yes, where the new format has room for them. You can change them with Song details. This way, the songs are still sorted by artist and album on your phone."],
    ["Which format is best?", "MP3 for playing everywhere, WAV for editing, and FLAC to keep everything in a smaller file than WAV. OGG is used in games and by free software. M4A sounds a little better than MP3 at the same size."],
    ["How do I convert M4A or a voice memo from an iPhone to MP3?", "Drop the file here, keep MP3 as the format and press “Convert”. Several memos can be done in one go. The voice memos app saves M4A, which some Windows programs and upload forms refuse. MP3 is accepted nearly everywhere."],
    ["Which quality should I choose for MP3?", "192 kbit/s sounds good for music, and 128 is fine for most ears. For speech, less is enough. Going higher than the original does not add anything. A 128 kbit/s file does not sound better at 320."],
  ],
  related: ["compress-audio", "extract-audio", "trim-audio", "song-details"],
} satisfies Guide;
