/** The largest sound or video that is opened, in bytes. Anything larger is refused before it is read, so that it can never stop the page. */
export const MOST_MEDIA = 1_000_000_000;
export const MOST_MEDIA_PHONE = 500_000_000;
/** Opened sound takes many times the memory of its file: an hour of it needs up to 5 GB for a moment. So the sound of a longer video is not opened. */
export const MOST_MINUTES = 30;
export const MOST_MINUTES_PHONE = 10;
const isPhone = () => window.matchMedia("(pointer: coarse)").matches;
export const mostSeconds = (): number => (isPhone() ? MOST_MINUTES_PHONE : MOST_MINUTES) * 60;
export const mostMedia = (): number => (isPhone() ? MOST_MEDIA_PHONE : MOST_MEDIA);
