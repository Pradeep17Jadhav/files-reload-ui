import type { Guide } from "../guide";

export default {
  title: "Screen recorder with sound, no sign-up",
  description: "Record your screen online with sound and microphone, free and without a watermark. Save as MP4 or WebM. No install, no sign-up, no upload.",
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
    ["Why is the sound of the computer missing?", "You have to allow it in the window where you choose what to share. Most browsers offer it for a tab, and not for every window. Look for a switch such as “Also share tab audio” there. On a Mac, the sound of whole windows is often not offered at all."],
    ["Who can see my recording?", "Only you. It belongs to this tab and is not uploaded. Download it before you leave, since it is lost when the tab is closed or crashes. The page asks before you leave with a recording that is not saved. There is no watermark and no account."],
    ["Can I cut the recording?", "Yes. Press “Trim it” when it is ready, and take away the start and the end. This works without losing quality. For cuts in the middle, use a program for video editing."],
    ["Can I record a meeting?", "Technically yes. Ask everybody first, since recording people without their consent is against the law in many places. Tell people at the start and wait for their answer. Many meeting programs can also record by themselves and show that to everybody."],
    ["Can I record my voice at the same time?", "Yes. Leave “Record my microphone” on, and allow the microphone when your browser asks. This is good for tutorials, for lessons and for showing a problem to support. Headphones keep the sound of the computer out of your microphone."],
    ["Can I record only one window or tab?", "Yes. Your browser asks what to share before it starts: a tab, a window or the whole screen. Choose a tab to keep your other things private. Sharing one tab also keeps messages that pop up out of the recording. Close what nobody should see before you share the whole screen."],
    ["How do I open a WebM file from Firefox?", "Browsers and VLC play it. If you need MP4, record in Chrome or Edge instead. Windows players may need a free extra for WebM. YouTube and most chat programs take both formats."],
  ],
  related: ["trim-video", "mute-video", "extract-audio", "voice-recorder"],
} satisfies Guide;
