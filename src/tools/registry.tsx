import Checklist from "uireload/icons/Checklist";
import CutOutlined from "uireload/icons/CutOutlined";
import Polyline from "uireload/icons/Polyline";
import TableOutlined from "uireload/icons/TableOutlined";
import CompareArrows from "uireload/icons/CompareArrows";
import TextFields from "uireload/icons/TextFields";
import AppsOutlined from "uireload/icons/AppsOutlined";
import EmojiOutlined from "uireload/icons/EmojiOutlined";
import SmartphoneOutlined from "uireload/icons/SmartphoneOutlined";
import TuneOutlined from "uireload/icons/TuneOutlined";
import type { ComponentType, ReactNode } from "react";
import type { Takes } from "../engines/pdf/types";
import type { FileGroup } from "../lib/fileType";
import CameraOutlined from "uireload/icons/CameraOutlined";
import BlurOutlined from "uireload/icons/BlurOutlined";
import BuildOutlined from "uireload/icons/BuildOutlined";
import CloseFull from "uireload/icons/CloseFull";
import Crop from "uireload/icons/Crop";
import DeleteOutlined from "uireload/icons/DeleteOutlined";
import EditNoteOutlined from "uireload/icons/EditNoteOutlined";
import EraserOutlined from "uireload/icons/EraserOutlined";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import FormatListNumbered from "uireload/icons/FormatListNumbered";
import GaugeOutlined from "uireload/icons/GaugeOutlined";
import GridViewOutlined from "uireload/icons/GridViewOutlined";
import ImageOutlined from "uireload/icons/ImageOutlined";
import LockOpenOutlined from "uireload/icons/LockOpenOutlined";
import LockOutlined from "uireload/icons/LockOutlined";
import Merge from "uireload/icons/Merge";
import OpenFull from "uireload/icons/OpenFull";
import PenOutlined from "uireload/icons/PenOutlined";
import Refresh from "uireload/icons/Refresh";
import RoundedRectangleOutlined from "uireload/icons/RoundedRectangleOutlined";
import ShieldOutlined from "uireload/icons/ShieldOutlined";
import Split from "uireload/icons/Split";
import StampOutlined from "uireload/icons/StampOutlined";
import SwapHoriz from "uireload/icons/SwapHoriz";
import InfoOutlined from "uireload/icons/InfoOutlined";
import LayersOutlined from "uireload/icons/LayersOutlined";

export interface ToolMeta {
  /** Its address, its folder and the key of its saved options. */
  id: string;
  name: string;
  /** One sentence, for the card, the page and search engines. */
  description: string;
  group: FileGroup;
  icon: ReactNode;
  accepts: readonly FileGroup[];
  multiple: boolean;
  /** More words that people may search for. */
  keywords: string;
  /** Wants files that every other tool turns away. Nothing is known about their pages. */
  takes?: Takes;
  /** Offers to take a photo, on devices that are held in the hand. */
  camera?: true;
  /** Its results cannot be opened by other tools. */
  locks?: true;
  load(): Promise<{ default: ComponentType<ToolProps> }>;
}

/** What every tool page gets. */
export interface ToolProps {
  tool: ToolMeta;
}

const PDF = ["pdf"] as const;
const IMAGE = ["image"] as const;

/** Every tool. The home page, the search, the menus and "Continue with another tool" all read this list. */
export const TOOLS: readonly ToolMeta[] = [
  {
    id: "merge-pdf", name: "Merge PDF", group: "pdf", accepts: ["pdf", "image"], multiple: true, icon: <Merge />,
    description: "Join PDFs and pictures into one PDF, in the order you want.",
    keywords: "combine join add together images jpg", load: () => import("./merge-pdf"),
  },
  {
    id: "split-pdf", name: "Split PDF", group: "pdf", accepts: PDF, multiple: false, icon: <Split />,
    description: "Cut a PDF into several files: by page ranges, every few pages, or one file per page.",
    keywords: "separate divide cut ranges", load: () => import("./split-pdf"),
  },
  {
    id: "compress-pdf", name: "Compress PDF", group: "pdf", accepts: PDF, multiple: true, icon: <CloseFull />,
    description: "Make a PDF smaller while its text stays sharp.",
    keywords: "reduce size shrink smaller optimize mb kb", load: () => import("./compress-pdf"),
  },
  {
    id: "fit-size", name: "Make files fit a limit", group: "pdf", accepts: ["pdf", "image"], multiple: true, icon: <GaugeOutlined />,
    description: "Turn PDFs and pictures into one PDF under the size a form or an email allows.",
    keywords: "limit upload kb mb form email attachment merge compress maximum size", load: () => import("./fit-size"),
  },
  {
    id: "rearrange-pdf", name: "Rearrange PDF pages", group: "pdf", accepts: PDF, multiple: false, icon: <GridViewOutlined />,
    description: "Reorder the pages of a PDF by dragging them. Turn, delete or add pages too.",
    keywords: "organize organise sort arrange reorder order move drag pages blank delete rotate", load: () => import("./rearrange-pdf"),
  },
  {
    id: "extract-pages", name: "Extract pages", group: "pdf", accepts: PDF, multiple: false, icon: <LayersOutlined />,
    description: "Take the pages you need out of a PDF into a new one.",
    keywords: "select pick save pages pdf", load: () => import("./extract-pages"),
  },
  {
    id: "remove-pages", name: "Remove pages", group: "pdf", accepts: PDF, multiple: false, icon: <DeleteOutlined />,
    description: "Delete pages from a PDF by clicking them or typing their numbers.",
    keywords: "delete pages pdf", load: () => import("./remove-pages"),
  },
  {
    id: "sign-pdf", name: "Sign PDF", group: "pdf", accepts: PDF, multiple: false, icon: <PenOutlined />,
    description: "Draw, type or upload your signature and put it on a page.",
    keywords: "signature initials esign ink", load: () => import("./sign-pdf"),
  },
  {
    id: "fill-pdf", name: "Fill in PDF forms", group: "pdf", accepts: PDF, multiple: false, icon: <EditNoteOutlined />,
    description: "Type into the fields of a PDF form, and make the answers permanent if you like.",
    keywords: "form fields flatten acroform checkbox", load: () => import("./fill-pdf"),
  },
  {
    id: "create-pdf-form", name: "Create PDF form", group: "pdf", accepts: PDF, multiple: false, icon: <Checklist />,
    description: "Put fields on a PDF, so that others can fill it in on a screen.",
    keywords: "fillable form fields add text box checkbox dropdown make", load: () => import("./create-pdf-form"),
  },
  {
    id: "redact-pdf", name: "Redact PDF", group: "pdf", accepts: PDF, multiple: false, icon: <EraserOutlined />,
    description: "Black out names, numbers and pictures, and really remove them from the file.",
    keywords: "black out hide censor remove text private sensitive", load: () => import("./redact-pdf"),
  },
  {
    id: "images-to-pdf", name: "Images to PDF", group: "pdf", accepts: IMAGE, multiple: true, icon: <ImageOutlined />,
    description: "Turn JPG, PNG and other pictures into a PDF, one per page.",
    keywords: "jpg to pdf png photo convert", load: () => import("./images-to-pdf"),
  },
  {
    id: "scan-to-pdf", name: "Scan to PDF", group: "pdf", accepts: IMAGE, multiple: true, camera: true, icon: <SmartphoneOutlined />,
    description: "Turn photos of paper into a clean, straight PDF with your phone or computer.",
    keywords: "camera document scanner photo paper receipt straighten phone", load: () => import("./scan-to-pdf"),
  },
  {
    id: "ocr-pdf", name: "OCR PDF", group: "pdf", accepts: ["pdf", "image"], multiple: true, icon: <TextFields />,
    description: "Read the text in scans and photos, to search it, copy it or save it.",
    keywords: "text recognition scan searchable image to text extract copy hindi", load: () => import("./ocr-pdf"),
  },
  {
    id: "compare-pdf", name: "Compare PDF", group: "pdf", accepts: PDF, multiple: true, icon: <CompareArrows />,
    description: "See what changed between two PDFs, side by side, in the text and in the looks.",
    keywords: "difference diff changes versions contract", load: () => import("./compare-pdf"),
  },
  {
    id: "pdf-to-images", name: "PDF to images", group: "pdf", accepts: PDF, multiple: true, icon: <FileTextOutlined />,
    description: "Save every page of a PDF as a JPG, PNG or WebP picture.",
    keywords: "pdf to jpg png webp convert export dpi", load: () => import("./pdf-to-images"),
  },
  {
    id: "pdf-to-excel", name: "PDF to Excel", group: "pdf", accepts: PDF, multiple: true, icon: <TableOutlined />,
    description: "Take the tables out of a PDF into an Excel or CSV file.",
    keywords: "xlsx csv spreadsheet table bank statement convert extract", load: () => import("./pdf-to-excel"),
  },
  {
    id: "extract-images", name: "Extract images", group: "pdf", accepts: PDF, multiple: true, icon: <CameraOutlined />,
    description: "Save the pictures inside a PDF, in their original size.",
    keywords: "pictures photos pull out save pdf jpg png", load: () => import("./extract-images"),
  },
  {
    id: "rotate-pdf", name: "Rotate PDF", group: "pdf", accepts: PDF, multiple: true, icon: <Refresh />,
    description: "Turn all pages of a PDF, or only some, and save it that way.",
    keywords: "turn sideways landscape portrait", load: () => import("./rotate-pdf"),
  },
  {
    id: "page-numbers", name: "Add page numbers", group: "pdf", accepts: PDF, multiple: true, icon: <FormatListNumbered />,
    description: "Number the pages of a PDF, with your own position, style and start.",
    keywords: "pagination footer pdf", load: () => import("./page-numbers"),
  },
  {
    id: "watermark-pdf", name: "Watermark PDF", group: "pdf", accepts: PDF, multiple: true, icon: <StampOutlined />,
    description: "Put text or a logo over the pages of a PDF.",
    keywords: "stamp logo confidential draft", load: () => import("./watermark-pdf"),
  },
  {
    id: "crop-pdf", name: "Crop PDF", group: "pdf", accepts: PDF, multiple: false, icon: <Crop />,
    description: "Trim the margins of PDF pages, or show only a part of them.",
    keywords: "trim margins cut", load: () => import("./crop-pdf"),
  },
  {
    id: "protect-pdf", name: "Protect PDF", group: "pdf", accepts: PDF, multiple: true, locks: true, icon: <LockOutlined />,
    description: "Lock a PDF with a password and strong AES-256 encryption.",
    keywords: "password encrypt lock secure", load: () => import("./protect-pdf"),
  },
  {
    id: "unlock-pdf", name: "Unlock PDF", group: "pdf", accepts: PDF, multiple: true, takes: "protected", icon: <LockOpenOutlined />,
    description: "Remove the password from a PDF, if you know it.",
    keywords: "password decrypt remove", load: () => import("./unlock-pdf"),
  },
  {
    id: "pdf-details", name: "Edit PDF details", group: "pdf", accepts: PDF, multiple: false, icon: <InfoOutlined />,
    description: "See, change or remove the title, author and other details of a PDF.",
    keywords: "metadata title author keywords properties privacy", load: () => import("./pdf-details"),
  },
  {
    id: "repair-pdf", name: "Repair PDF", group: "pdf", accepts: PDF, multiple: true, takes: "damaged", icon: <BuildOutlined />,
    description: "Try to bring back a PDF that is damaged or does not open.",
    keywords: "fix broken corrupt recover damaged", load: () => import("./repair-pdf"),
  },
  {
    id: "compress-image", name: "Compress image", group: "image", accepts: IMAGE, multiple: true, icon: <CloseFull />,
    description: "Make pictures smaller by quality, or down to a size such as 50 KB.",
    keywords: "reduce size shrink smaller optimize jpg png webp kb photo", load: () => import("./compress-image"),
  },
  {
    id: "convert-image", name: "Convert image", group: "image", accepts: IMAGE, multiple: true, icon: <SwapHoriz />,
    description: "Change pictures between JPG, PNG, WebP, AVIF, JPEG XL, GIF, BMP, TIFF and ICO.",
    keywords: "to jpg from jpg jpeg jxl heic svg icon favicon format", load: () => import("./convert-image"),
  },
  {
    id: "resize-image", name: "Resize image", group: "image", accepts: IMAGE, multiple: true, icon: <OpenFull />,
    description: "Set a new size in pixels or percent, for one picture or many.",
    keywords: "scale dimensions width height pixels", load: () => import("./resize-image"),
  },
  {
    id: "crop-image", name: "Crop image", group: "image", accepts: IMAGE, multiple: false, icon: <Crop />,
    description: "Cut out the part you want, free, in a fixed shape or as a circle.",
    keywords: "trim cut circle square profile", load: () => import("./crop-image"),
  },
  {
    id: "rotate-image", name: "Rotate image", group: "image", accepts: IMAGE, multiple: true, icon: <Refresh />,
    description: "Turn, flip or straighten pictures.",
    keywords: "flip mirror turn straighten", load: () => import("./rotate-image"),
  },
  {
    id: "round-corners", name: "Round corners", group: "image", accepts: IMAGE, multiple: true, icon: <RoundedRectangleOutlined />,
    description: "Give pictures round corners, on a clear or colored background.",
    keywords: "border radius rounded edges", load: () => import("./round-corners"),
  },
  {
    id: "watermark-image", name: "Watermark image", group: "image", accepts: IMAGE, multiple: true, icon: <StampOutlined />,
    description: "Put your name or logo on a whole batch of pictures.",
    keywords: "logo text stamp copyright", load: () => import("./watermark-image"),
  },
  {
    id: "blur-faces", name: "Blur faces", group: "image", accepts: IMAGE, multiple: true, icon: <BlurOutlined />,
    description: "Find faces and blur them, or hide any other part of a picture.",
    keywords: "hide censor pixelate face privacy number plate", load: () => import("./blur-faces"),
  },
  {
    id: "remove-background", name: "Remove background", group: "image", accepts: IMAGE, multiple: true, icon: <CutOutlined />,
    description: "Cut out a person, a product or an animal, on a clear or colored background.",
    keywords: "background remover transparent cutout png white background product passport", load: () => import("./remove-background"),
  },
  {
    id: "photo-editor", name: "Photo editor", group: "image", accepts: IMAGE, multiple: false, icon: <TuneOutlined />,
    description: "Change the light and colors of a photo, use a filter, and write on it.",
    keywords: "brightness contrast saturation filter sepia black and white sharpen add text to photo", load: () => import("./photo-editor"),
  },
  {
    id: "meme-generator", name: "Meme generator", group: "image", accepts: IMAGE, multiple: false, icon: <EmojiOutlined />,
    description: "Put bold text on your own picture and save it as a meme.",
    keywords: "meme maker caption text on picture funny", load: () => import("./meme-generator"),
  },
  {
    id: "image-to-svg", name: "Image to SVG", group: "image", accepts: IMAGE, multiple: true, icon: <Polyline />,
    description: "Turn a logo or drawing into an SVG that stays sharp at any size.",
    keywords: "vectorize vector trace png to svg jpg to svg logo convert", load: () => import("./image-to-svg"),
  },
  {
    id: "favicon-generator", name: "Favicon generator", group: "image", accepts: IMAGE, multiple: false, icon: <AppsOutlined />,
    description: "Turn one picture into every icon a website or web app needs.",
    keywords: "favicon ico app icon apple touch android manifest website png", load: () => import("./favicon-generator"),
  },
  {
    id: "remove-metadata", name: "Remove photo details", group: "image", accepts: IMAGE, multiple: true, icon: <ShieldOutlined />,
    description: "Take the location, camera and date out of photos.",
    keywords: "exif gps metadata privacy location", load: () => import("./remove-metadata"),
  },
];

export const toolPath = (tool: ToolMeta): string => `/${tool.id}/`;

export function searchTools(text: string): readonly ToolMeta[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return TOOLS.filter((tool) => {
    const all = `${tool.name} ${tool.keywords} ${tool.description}`.toLowerCase();
    return words.every((word) => all.includes(word));
  });
}

/** Tools that take all of these files at once. */
export function toolsFor(groups: readonly FileGroup[]): readonly ToolMeta[] {
  if (!groups.length) return [];
  return TOOLS.filter((tool) => groups.every((group) => tool.accepts.includes(group)) && (groups.length === 1 || tool.multiple));
}
