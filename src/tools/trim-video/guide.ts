import type { Guide } from "../guide";

export default {
  title: "Trim video without losing quality, free",
  description: "Trim MP4, MOV, WebM and MKV videos online without losing quality. Cut off the start and end in seconds. Free, no watermark, and no upload.",
  how: "How to trim a video",
  steps: [
    "Choose a video. It is not uploaded, so this takes a moment only.",
    "Set the start and the end with the line, the times or the buttons.",
    "Press “Trim video”, and download the result.",
  ],
  facts: [
    ["Opens", "MP4, MOV, WebM and MKV"],
    ["Largest file", "1 GB on a computer, 500 MB on a phone"],
    ["Saves", "The same format and quality as before"],
  ],
  questions: [
    ["Does trimming make the video look worse?", "No. Picture and sound are copied as they are. Nothing is compressed again. This also makes it fast, since a large file takes seconds and not minutes. There is no watermark on the result."],
    ["Why does my cut begin a little earlier?", "Without writing the video again, it can only begin at certain pictures. They are often 1 to 10 seconds apart. The page shows where your cut will really begin. Set your start a moment later if something at the beginning must not be seen. Play the part once before you save it."],
    ["Why is there a limit on the size?", "So that your browser never freezes. A larger file is refused at once, before it is read. For films and long recordings over 1 GB, use a program that is installed on your computer."],
    ["Can I cut a part out of the middle?", "Not in one go. Trim the part before it and the part after it, each from the original. They stay two files. To put them together as one video, you need a program for video editing, such as the free Shotcut."],
    ["Can I trim a video on my phone?", "Yes, up to 500 MB. It works in the browser of the phone, and needs no app. Videos from the gallery open directly. iPhone videos in MOV stay MOV."],
    ["Is my video uploaded?", "No. It is cut on your own device, so you do not wait for an upload, and nobody else sees it. This is good for videos of children, screen recordings from work and everything else that is private."],
    ["Does trimming make the file smaller?", "Yes, by about as much as you cut away. Half of the video has about half of the size. If it is still too large for WhatsApp or email, cut it into several short parts. This site does not compress videos."],
  ],
  related: ["mute-video", "extract-audio", "screen-recorder", "trim-audio"],
} satisfies Guide;
