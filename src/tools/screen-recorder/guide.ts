import type { Guide } from "../guide";

export default {
  title: "Screen recorder with sound, no sign-up",
  how: "How to record your screen",
  steps: [
    "Choose whether to record your microphone and the sound of the computer.",
    "Press “Start recording”, and choose a screen, a window or a tab.",
    "Press “Stop”, look at the recording, and download it.",
  ],
  facts: [
    ["Saves", "MP4 in Chrome and Edge, WebM in Firefox"],
    ["Longest recording", "30 minutes"],
    ["Works on", "Computers. Phones do not let websites record the screen"],
    ["Watermark", "None"],
  ],
  questions: [
    ["Why is the sound of the computer missing?", "You have to allow it in the window where you choose what to share. Most browsers offer it for a tab, and not for every window."],
    ["Who can see my recording?", "Only you. It belongs to this tab and is not uploaded. Download it before you leave, since it is lost when the tab is closed or crashes."],
    ["Can I cut the recording?", "Yes. Press “Trim it” when it is ready, and take away the start and the end."],
    ["Can I record a meeting?", "Technically yes. Ask everybody first, since recording people without their consent is against the law in many places."],
  ],
  related: ["trim-video", "mute-video", "extract-audio", "voice-recorder"],
} satisfies Guide;
