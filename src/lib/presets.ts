export interface PicturePreset {
  id: string;
  name: string;
  group: "photo" | "social" | "screen";
  width: number;
  height: number;
  /** The most bytes allowed, where there is a limit that matters. */
  limit?: number;
  /** Has to be a JPG. */
  jpg?: boolean;
  /** The page that asks for it. The number was read there on 30 December 2026. */
  source?: string;
}

export const PICTURE_PRESETS: readonly PicturePreset[] = [
  {
    id: "us-visa", name: "US visa photo", group: "photo", width: 600, height: 600, limit: 240_000, jpg: true,
    source: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html",
  },
  { id: "in-passport", name: "Indian passport photo", group: "photo", width: 630, height: 810, jpg: true, source: "https://eoiyerevan.gov.in/pdf/Guidelines%20for%20ICAO%20Compliant%20Photographs%20for%20Passport%20Applications.pdf" },
  { id: "uk-passport", name: "UK passport photo", group: "photo", width: 600, height: 750, jpg: true, source: "https://www.gov.uk/photos-for-passports/digital-photo-rules" },
  { id: "uk-print", name: "35 × 45 mm at 300 DPI", group: "photo", width: 413, height: 531, source: "https://www.gov.uk/photos-for-passports/photo-requirements" },
  { id: "ig-square", name: "Instagram square", group: "social", width: 1080, height: 1080, source: "https://help.instagram.com/1631821640426723" },
  { id: "ig-tall", name: "Instagram portrait", group: "social", width: 1080, height: 1350, source: "https://help.instagram.com/1631821640426723" },
  { id: "ig-wide", name: "Instagram landscape", group: "social", width: 1080, height: 566, source: "https://help.instagram.com/1631821640426723" },
  { id: "youtube", name: "YouTube thumbnail", group: "social", width: 1280, height: 720, limit: 2_000_000, source: "https://support.google.com/youtube/answer/72431" },
  { id: "li-cover", name: "LinkedIn cover", group: "social", width: 1584, height: 396, source: "https://www.linkedin.com/help/linkedin/answer/49960" },
  { id: "li-logo", name: "LinkedIn page logo", group: "social", width: 400, height: 400, source: "https://www.linkedin.com/help/linkedin/answer/a563309" },
  { id: "li-page", name: "LinkedIn page cover", group: "social", width: 4200, height: 700, source: "https://www.linkedin.com/help/linkedin/answer/a563309" },
  { id: "1920x1080", name: "Full HD", group: "screen", width: 1920, height: 1080 },
  { id: "1280x720", name: "HD", group: "screen", width: 1280, height: 720 },
  { id: "3840x2160", name: "4K", group: "screen", width: 3840, height: 2160 },
  { id: "1080x1080", name: "Square", group: "screen", width: 1080, height: 1080 },
  { id: "1080x1920", name: "Tall", group: "screen", width: 1080, height: 1920 },
  { id: "800x600", name: "Email", group: "screen", width: 800, height: 600 },
];
export const findPreset = (id: string): PicturePreset | undefined => PICTURE_PRESETS.find((preset) => preset.id === id);
/** Some groups of presets, as choices with their size. */
export const presetChoices = (...groups: PicturePreset["group"][]): { value: string; label: string }[] =>
  groups.flatMap((group) => PICTURE_PRESETS.filter((preset) => preset.group === group))
    .map(({ id, name, width, height }) => ({ value: id, label: `${name}, ${width} × ${height}` }));

export type SizeUnit = "KB" | "MB";
/** Bytes for a size typed by a person. */
export const toBytes = (size: number, unit: SizeUnit): number => Math.round(size * (unit === "KB" ? 1000 : 1_000_000));

export interface LimitPreset {
  name: string;
  size: number;
  unit: SizeUnit;
}
/** One that is not from a site, but asked for often. */
const plain = (size: number, unit: SizeUnit): LimitPreset => ({ name: `${size} ${unit}`, size, unit });

/** Outlook.com takes 20 MB for each message, and files grow by a third on their way: https://support.microsoft.com */
const OUTLOOK: LimitPreset = { name: "Outlook.com email, 14 MB", size: 14, unit: "MB" };
export const PDF_LIMITS: readonly LimitPreset[] = [
  plain(100, "KB"), plain(200, "KB"), plain(500, "KB"), plain(1, "MB"), plain(2, "MB"), plain(5, "MB"), plain(10, "MB"), OUTLOOK,
];
export const AUDIO_LIMITS: readonly LimitPreset[] = [
  plain(500, "KB"), plain(1, "MB"), plain(2, "MB"), plain(5, "MB"), plain(8, "MB"), plain(10, "MB"), plain(16, "MB"), plain(25, "MB"), OUTLOOK,
];
export const IMAGE_LIMITS: readonly LimitPreset[] = [
  plain(20, "KB"), plain(50, "KB"), plain(100, "KB"), plain(200, "KB"),
  { name: "US visa photo, 240 KB", size: 240, unit: "KB" }, plain(500, "KB"), plain(1, "MB"),
  { name: "YouTube thumbnail, 2 MB", size: 2, unit: "MB" },
];
