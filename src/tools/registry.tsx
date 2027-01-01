import type { ComponentType, ReactNode } from "react";
import AlbumOutlined from "uireload/icons/AlbumOutlined";
import AppsOutlined from "uireload/icons/AppsOutlined";
import BarChartOutlined from "uireload/icons/BarChartOutlined";
import BlurOutlined from "uireload/icons/BlurOutlined";
import BrushOutlined from "uireload/icons/BrushOutlined";
import BuildOutlined from "uireload/icons/BuildOutlined";
import CameraOutlined from "uireload/icons/CameraOutlined";
import CenterFocusOutlined from "uireload/icons/CenterFocusOutlined";
import Checklist from "uireload/icons/Checklist";
import CloseFull from "uireload/icons/CloseFull";
import CompareArrows from "uireload/icons/CompareArrows";
import Contrast from "uireload/icons/Contrast";
import Crop from "uireload/icons/Crop";
import Code from "uireload/icons/Code";
import CutOutlined from "uireload/icons/CutOutlined";
import DashboardOutlined from "uireload/icons/DashboardOutlined";
import DataArray from "uireload/icons/DataArray";
import DataObject from "uireload/icons/DataObject";
import DeleteOutlined from "uireload/icons/DeleteOutlined";
import DevicesOutlined from "uireload/icons/DevicesOutlined";
import DiffOutlined from "uireload/icons/DiffOutlined";
import EditNoteOutlined from "uireload/icons/EditNoteOutlined";
import EmojiOutlined from "uireload/icons/EmojiOutlined";
import EraserOutlined from "uireload/icons/EraserOutlined";
import FastRewindOutlined from "uireload/icons/FastRewindOutlined";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import Fingerprint from "uireload/icons/Fingerprint";
import FormatListNumbered from "uireload/icons/FormatListNumbered";
import GaugeOutlined from "uireload/icons/GaugeOutlined";
import Grid from "uireload/icons/Grid";
import GridViewOutlined from "uireload/icons/GridViewOutlined";
import HeadphonesOutlined from "uireload/icons/HeadphonesOutlined";
import ImageOutlined from "uireload/icons/ImageOutlined";
import InfoOutlined from "uireload/icons/InfoOutlined";
import KeyOutlined from "uireload/icons/KeyOutlined";
import ScreenShareOutlined from "uireload/icons/ScreenShareOutlined";
import ReceiptLongOutlined from "uireload/icons/ReceiptLongOutlined";
import LayersOutlined from "uireload/icons/LayersOutlined";
import LayoutOutlined from "uireload/icons/LayoutOutlined";
import LockOpenOutlined from "uireload/icons/LockOpenOutlined";
import LockOutlined from "uireload/icons/LockOutlined";
import Merge from "uireload/icons/Merge";
import MicOutlined from "uireload/icons/MicOutlined";
import MovieOutlined from "uireload/icons/MovieOutlined";
import MusicOutlined from "uireload/icons/MusicOutlined";
import MuteOutlined from "uireload/icons/MuteOutlined";
import OpenFull from "uireload/icons/OpenFull";
import PaletteOutlined from "uireload/icons/PaletteOutlined";
import PasswordOutlined from "uireload/icons/PasswordOutlined";
import PenOutlined from "uireload/icons/PenOutlined";
import Polyline from "uireload/icons/Polyline";
import QrCodeOutlined from "uireload/icons/QrCodeOutlined";
import Refresh from "uireload/icons/Refresh";
import RoundedRectangleOutlined from "uireload/icons/RoundedRectangleOutlined";
import RulerOutlined from "uireload/icons/RulerOutlined";
import ShapeRectangle from "uireload/icons/ShapeRectangle";
import ShieldOutlined from "uireload/icons/ShieldOutlined";
import SmartphoneOutlined from "uireload/icons/SmartphoneOutlined";
import SparkleOutlined from "uireload/icons/SparkleOutlined";
import Split from "uireload/icons/Split";
import SquareOutlined from "uireload/icons/SquareOutlined";
import StampOutlined from "uireload/icons/StampOutlined";
import SwapHoriz from "uireload/icons/SwapHoriz";
import TableOutlined from "uireload/icons/TableOutlined";
import TextFields from "uireload/icons/TextFields";
import TimerOutlined from "uireload/icons/TimerOutlined";
import TuneOutlined from "uireload/icons/TuneOutlined";
import ViewColumnOutlined from "uireload/icons/ViewColumnOutlined";
import VolumeOutlined from "uireload/icons/VolumeOutlined";
import type { Takes } from "../engines/pdf/types";
import { groupOf, type FileGroup, type InputKind } from "../lib/fileType";

/** The kinds of tools: one for each kind of file, videos, whose files count as sound, and those for texts and codes, which mostly need no file. */
export type ToolGroup = FileGroup | "video" | "code";

/** What people come to do, in the order of the home page. */
export const TOPICS = {
  pdf: ["pages", "turn", "write", "guard"],
  image: ["size", "improve", "create", "export"],
  audio: ["cut", "sound", "files", "studio"],
  video: ["record", "clip"],
  code: ["data", "versions", "secrets", "qr"],
} as const satisfies Record<ToolGroup, readonly string[]>;
export type Topic = (typeof TOPICS)[ToolGroup][number];

export interface ToolMeta {
  /** Its address, its folder and the key of its saved options. */
  id: string;
  name: string;
  /** One sentence, for the card, the page and search engines. */
  description: string;
  group: ToolGroup;
  /** The section of the home page that it is in. */
  topic: Topic;
  icon: ReactNode;
  /** Empty for a tool that does not start with files. */
  accepts: readonly FileGroup[];
  multiple: boolean;
  /** More words that people may search for. */
  keywords: string;
  /** Wants files that every other tool turns away. Nothing is known about their pages. */
  takes?: Takes;
  /** Takes only these of all the kinds in its groups. */
  only?: readonly InputKind[];
  /** The tool for those that are turned away because of that. */
  otherwise?: string;
  /** Offers to take a photo, on devices that are held in the hand. */
  camera?: true;
  /** Is about the file as it came, so pictures cannot be cropped or turned on the way. */
  asIs?: true;
  /** Works on the whole video, and not only on its sound. */
  video?: true;
  /** Can copy the sound of a video that is too long to open. */
  copiesLong?: true;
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
const AUDIO = ["audio"] as const;
const VIDEOS = ["mp4", "mov", "webm"] as const;

/** Every tool. The home page, the search, the menus and "Continue with another tool" all read this list. */
export const TOOLS: readonly ToolMeta[] = [
  {
    id: "merge-pdf", name: "Merge PDF", group: "pdf", topic: "pages", accepts: ["pdf", "image"], multiple: true, icon: <Merge />,
    description: "Join PDFs and pictures into one PDF, in the order you want.",
    keywords: "combine join add together images jpg", load: () => import("./merge-pdf"),
  },
  {
    id: "split-pdf", name: "Split PDF", group: "pdf", topic: "pages", accepts: PDF, multiple: false, icon: <Split />,
    description: "Cut a PDF into several files: by page ranges, every few pages, or one file per page.",
    keywords: "separate divide cut ranges", load: () => import("./split-pdf"),
  },
  {
    id: "compress-pdf", name: "Compress PDF", group: "pdf", topic: "guard", accepts: PDF, multiple: true, icon: <CloseFull />,
    description: "Make a PDF smaller while its text stays sharp.",
    keywords: "reduce size shrink smaller optimize mb kb", load: () => import("./compress-pdf"),
  },
  {
    id: "fit-size", name: "Make files fit a limit", group: "pdf", topic: "guard", accepts: ["pdf", "image"], multiple: true, icon: <GaugeOutlined />,
    description: "Turn PDFs and pictures into one PDF under the size a form or an email allows.",
    keywords: "limit upload kb mb form email attachment merge compress maximum size", load: () => import("./fit-size"),
  },
  {
    id: "rearrange-pdf", name: "Rearrange PDF pages", group: "pdf", topic: "pages", accepts: PDF, multiple: false, icon: <GridViewOutlined />,
    description: "Reorder the pages of a PDF by dragging them. Turn, delete or add pages too.",
    keywords: "organize organise sort arrange reorder order move drag pages blank delete rotate", load: () => import("./rearrange-pdf"),
  },
  {
    id: "extract-pages", name: "Extract pages", group: "pdf", topic: "pages", accepts: PDF, multiple: false, icon: <LayersOutlined />,
    description: "Take the pages you need out of a PDF into a new one.",
    keywords: "select pick save pages pdf", load: () => import("./extract-pages"),
  },
  {
    id: "remove-pages", name: "Remove pages", group: "pdf", topic: "pages", accepts: PDF, multiple: false, icon: <DeleteOutlined />,
    description: "Delete pages from a PDF by clicking them or typing their numbers.",
    keywords: "delete pages pdf", load: () => import("./remove-pages"),
  },
  {
    id: "sign-pdf", name: "Sign PDF", group: "pdf", topic: "write", accepts: PDF, multiple: false, icon: <PenOutlined />,
    description: "Draw, type or upload your signature and put it on a page.",
    keywords: "signature initials esign ink", load: () => import("./sign-pdf"),
  },
  {
    id: "fill-pdf", name: "Fill in PDF forms", group: "pdf", topic: "write", accepts: PDF, multiple: false, icon: <EditNoteOutlined />,
    description: "Type into the fields of a PDF form, and make the answers permanent if you like.",
    keywords: "form fields flatten acroform checkbox", load: () => import("./fill-pdf"),
  },
  {
    id: "create-pdf-form", name: "Create PDF form", group: "pdf", topic: "write", accepts: PDF, multiple: false, icon: <Checklist />,
    description: "Put fields on a PDF, so that others can fill it in on a screen.",
    keywords: "fillable form fields add text box checkbox dropdown make", load: () => import("./create-pdf-form"),
  },
  {
    id: "redact-pdf", name: "Redact PDF", group: "pdf", topic: "guard", accepts: PDF, multiple: false, icon: <EraserOutlined />,
    description: "Black out names, numbers and pictures, and really remove them from the file.",
    keywords: "black out hide censor remove text private sensitive", load: () => import("./redact-pdf"),
  },
  {
    id: "images-to-pdf", name: "Images to PDF", group: "pdf", topic: "turn", accepts: IMAGE, multiple: true, icon: <ImageOutlined />,
    description: "Turn JPG, PNG and other pictures into a PDF, one per page.",
    keywords: "jpg to pdf png photo convert", load: () => import("./images-to-pdf"),
  },
  {
    id: "scan-to-pdf", name: "Scan to PDF", group: "pdf", topic: "turn", accepts: IMAGE, multiple: true, camera: true, icon: <SmartphoneOutlined />,
    description: "Turn photos of paper into a clean, straight PDF with your phone or computer.",
    keywords: "camera document scanner photo paper receipt straighten phone", load: () => import("./scan-to-pdf"),
  },
  {
    id: "ocr-pdf", name: "OCR PDF", group: "pdf", topic: "turn", accepts: ["pdf", "image"], multiple: true, icon: <TextFields />,
    description: "Read the text in scans and photos, to search it, copy it or save it.",
    keywords: "text recognition scan searchable image to text extract copy hindi", load: () => import("./ocr-pdf"),
  },
  {
    id: "compare-pdf", name: "Compare PDF", group: "pdf", topic: "guard", accepts: PDF, multiple: true, icon: <CompareArrows />,
    description: "See what changed between two PDFs, side by side, in the text and in the looks.",
    keywords: "difference diff changes versions contract", load: () => import("./compare-pdf"),
  },
  {
    id: "pdf-to-images", name: "PDF to images", group: "pdf", topic: "turn", accepts: PDF, multiple: true, icon: <FileTextOutlined />,
    description: "Save every page of a PDF as a JPG, PNG or WebP picture.",
    keywords: "pdf to jpg png webp convert export dpi", load: () => import("./pdf-to-images"),
  },
  {
    id: "pdf-to-excel", name: "PDF to Excel", group: "pdf", topic: "turn", accepts: PDF, multiple: true, icon: <TableOutlined />,
    description: "Take the tables out of a PDF into an Excel or CSV file.",
    keywords: "xlsx csv spreadsheet table bank statement convert extract", load: () => import("./pdf-to-excel"),
  },
  {
    id: "extract-images", name: "Extract images", group: "pdf", topic: "turn", accepts: PDF, multiple: true, icon: <CameraOutlined />,
    description: "Save the pictures inside a PDF, in their original size.",
    keywords: "pictures photos pull out save pdf jpg png", load: () => import("./extract-images"),
  },
  {
    id: "rotate-pdf", name: "Rotate PDF", group: "pdf", topic: "pages", accepts: PDF, multiple: true, icon: <Refresh />,
    description: "Turn all pages of a PDF, or only some, and save it that way.",
    keywords: "turn sideways landscape portrait", load: () => import("./rotate-pdf"),
  },
  {
    id: "page-numbers", name: "Add page numbers", group: "pdf", topic: "write", accepts: PDF, multiple: true, icon: <FormatListNumbered />,
    description: "Number the pages of a PDF, with your own position, style and start.",
    keywords: "pagination footer pdf", load: () => import("./page-numbers"),
  },
  {
    id: "watermark-pdf", name: "Watermark PDF", group: "pdf", topic: "write", accepts: PDF, multiple: true, icon: <StampOutlined />,
    description: "Put text or a logo over the pages of a PDF.",
    keywords: "stamp logo confidential draft", load: () => import("./watermark-pdf"),
  },
  {
    id: "invoice-generator", name: "Invoice generator", group: "pdf", topic: "write", accepts: [], multiple: false, icon: <ReceiptLongOutlined />,
    description: "Make an invoice or receipt with GST, HSN codes and totals, and save it as a PDF.",
    keywords: "bill maker gst tax receipt create billing india rupee cgst sgst igst quotation", load: () => import("./invoice-generator"),
  },
  {
    id: "crop-pdf", name: "Crop PDF", group: "pdf", topic: "pages", accepts: PDF, multiple: false, icon: <Crop />,
    description: "Trim the margins of PDF pages, or show only a part of them.",
    keywords: "trim margins cut", load: () => import("./crop-pdf"),
  },
  {
    id: "resize-pdf", name: "Resize PDF pages", group: "pdf", topic: "pages", accepts: PDF, multiple: true, icon: <RulerOutlined />,
    description: "Change the page size of a PDF to A4, Letter or any other, by dragging or typing.",
    keywords: "page size a4 a3 a5 letter legal scale width height dimensions", load: () => import("./resize-pdf"),
  },
  {
    id: "pages-per-sheet", name: "Pages per sheet", group: "pdf", topic: "pages", accepts: PDF, multiple: true, icon: <DashboardOutlined />,
    description: "Put 2, 4 or more PDF pages on one sheet, or make a booklet to print and fold.",
    keywords: "n-up nup 2 in 1 4 in 1 booklet print handout save paper multiple pages", load: () => import("./pages-per-sheet"),
  },
  {
    id: "protect-pdf", name: "Protect PDF", group: "pdf", topic: "guard", accepts: PDF, multiple: true, locks: true, icon: <LockOutlined />,
    description: "Lock a PDF with a password and strong AES-256 encryption.",
    keywords: "password encrypt lock secure", load: () => import("./protect-pdf"),
  },
  {
    id: "unlock-pdf", name: "Unlock PDF", group: "pdf", topic: "guard", accepts: PDF, multiple: true, takes: "protected", icon: <LockOpenOutlined />,
    description: "Remove the password from a PDF, if you know it.",
    keywords: "password decrypt remove", load: () => import("./unlock-pdf"),
  },
  {
    id: "pdf-details", name: "Edit PDF details", group: "pdf", topic: "guard", accepts: PDF, multiple: false, icon: <InfoOutlined />,
    description: "See, change or remove the title, author and other details of a PDF.",
    keywords: "metadata title author keywords properties privacy", load: () => import("./pdf-details"),
  },
  {
    id: "repair-pdf", name: "Repair PDF", group: "pdf", topic: "guard", accepts: PDF, multiple: true, takes: "damaged", icon: <BuildOutlined />,
    description: "Try to bring back a PDF that is damaged or does not open.",
    keywords: "fix broken corrupt recover damaged", load: () => import("./repair-pdf"),
  },
  {
    id: "compress-image", name: "Compress image", group: "image", topic: "size", accepts: IMAGE, multiple: true, icon: <CloseFull />,
    description: "Make pictures smaller by quality, or down to a size such as 50 KB.",
    keywords: "reduce size shrink smaller optimize jpg png webp kb photo", load: () => import("./compress-image"),
  },
  {
    id: "convert-image", name: "Convert image", group: "image", topic: "export", accepts: IMAGE, multiple: true, icon: <SwapHoriz />,
    description: "Change pictures between JPG, PNG, WebP, AVIF, JPEG XL, GIF, BMP, TIFF and ICO.",
    keywords: "to jpg from jpg jpeg jxl heic svg icon favicon format", load: () => import("./convert-image"),
  },
  {
    id: "resize-image", name: "Resize image", group: "image", topic: "size", accepts: IMAGE, multiple: true, icon: <OpenFull />,
    description: "Set a new size in pixels or percent, for one picture or many.",
    keywords: "scale dimensions width height pixels", load: () => import("./resize-image"),
  },
  {
    id: "crop-image", name: "Crop image", group: "image", topic: "size", accepts: IMAGE, multiple: false, icon: <Crop />,
    description: "Cut out the part you want, free, in a fixed shape or as a circle.",
    keywords: "trim cut circle square profile", load: () => import("./crop-image"),
  },
  {
    id: "image-sizes", name: "Image in many sizes", group: "image", topic: "size", accepts: IMAGE, multiple: true, icon: <DevicesOutlined />,
    description: "Save one logo or picture in many sizes at once, such as 16, 32 and 512 pixels, as a ZIP.",
    keywords: "icon sizes 16x16 32x32 128x128 512x512 logo batch multiple resolutions developer zip app store", load: () => import("./image-sizes"),
  },
  {
    id: "square-image", name: "Make image square", group: "image", topic: "size", accepts: IMAGE, multiple: true, icon: <SquareOutlined />,
    description: "Make a picture square: keep all of it with blurred, colored or clear sides, or zoom in and choose the part to show.",
    keywords: "profile picture dp whatsapp instagram no crop aspect ratio fill sides blur background fit", load: () => import("./square-image"),
  },
  {
    id: "rotate-image", name: "Rotate image", group: "image", topic: "size", accepts: IMAGE, multiple: true, icon: <Refresh />,
    description: "Turn, flip or straighten pictures.",
    keywords: "flip mirror turn straighten", load: () => import("./rotate-image"),
  },
  {
    id: "round-corners", name: "Round corners", group: "image", topic: "size", accepts: IMAGE, multiple: true, icon: <RoundedRectangleOutlined />,
    description: "Give pictures round corners, on a clear or colored background.",
    keywords: "border radius rounded edges", load: () => import("./round-corners"),
  },
  {
    id: "add-border", name: "Add border to image", group: "image", topic: "create", accepts: IMAGE, multiple: true, icon: <ShapeRectangle />,
    description: "Put a frame around pictures: plain, instant photo style, or with a soft shadow.",
    keywords: "frame border polaroid white shadow edge outline padding", load: () => import("./add-border"),
  },
  {
    id: "join-images", name: "Join images", group: "image", topic: "create", accepts: IMAGE, multiple: true, icon: <ViewColumnOutlined />,
    description: "Put pictures side by side or one below the other, as one picture.",
    keywords: "merge combine stitch append horizontal vertical side by side together screenshots", load: () => import("./join-images"),
  },
  {
    id: "collage-maker", name: "Collage maker", group: "image", topic: "create", accepts: IMAGE, multiple: true, icon: <LayoutOutlined />,
    description: "Lay out your photos as a collage, and drag each one to its place.",
    keywords: "photo grid collage layout combine pictures instagram story frame template", load: () => import("./collage-maker"),
  },
  {
    id: "split-image", name: "Split image", group: "image", topic: "size", accepts: IMAGE, multiple: false, icon: <Grid />,
    description: "Cut a picture into equal pieces, such as a 3 × 3 grid for Instagram.",
    keywords: "grid tiles pieces slice cut instagram carousel panorama rows columns puzzle", load: () => import("./split-image"),
  },
  {
    id: "watermark-image", name: "Watermark image", group: "image", topic: "create", accepts: IMAGE, multiple: true, icon: <StampOutlined />,
    description: "Put your name or logo on a whole batch of pictures.",
    keywords: "logo text stamp copyright", load: () => import("./watermark-image"),
  },
  {
    id: "blur-faces", name: "Blur faces", group: "image", topic: "improve", accepts: IMAGE, multiple: true, icon: <BlurOutlined />,
    description: "Find faces and blur them, or hide any other part of a picture.",
    keywords: "hide censor pixelate face privacy number plate", load: () => import("./blur-faces"),
  },
  {
    id: "remove-background", name: "Remove background", group: "image", topic: "improve", accepts: IMAGE, multiple: true, icon: <CutOutlined />,
    description: "Cut out a person, a product or an animal, on a clear or colored background.",
    keywords: "background remover transparent cutout png white background product passport", load: () => import("./remove-background"),
  },
  {
    id: "erase-objects", name: "Erase objects from photo", group: "image", topic: "improve", accepts: IMAGE, multiple: true, icon: <BrushOutlined />,
    description: "Paint over people, wires, dust or spots, and the picture fills in what was behind them.",
    keywords: "object remover cleanup eraser retouch inpaint heal blemish remove person text wire", load: () => import("./erase-objects"),
  },
  {
    id: "photo-enhancer", name: "Photo enhancer", group: "image", topic: "improve", accepts: IMAGE, multiple: true, icon: <SparkleOutlined />,
    description: "Give photos better light, contrast and color by itself, one by one or many at once.",
    keywords: "auto enhance improve fix dark photo lightroom exposure highlights shadows clarity vibrance noise", load: () => import("./photo-enhancer"),
  },
  {
    id: "photo-editor", name: "Photo editor", group: "image", topic: "improve", accepts: IMAGE, multiple: false, icon: <TuneOutlined />,
    description: "Change the light and colors of a photo, use a filter, and write on it.",
    keywords: "brightness contrast saturation filter sepia black and white sharpen add text to photo", load: () => import("./photo-editor"),
  },
  {
    id: "meme-generator", name: "Meme generator", group: "image", topic: "create", accepts: IMAGE, multiple: false, icon: <EmojiOutlined />,
    description: "Put bold text on your own picture and save it as a meme.",
    keywords: "meme maker caption text on picture funny", load: () => import("./meme-generator"),
  },
  {
    id: "images-to-gif", name: "Images to GIF", group: "image", topic: "create", accepts: IMAGE, multiple: true, icon: <MovieOutlined />,
    description: "Make an animated GIF out of your pictures, with your own speed and order.",
    keywords: "gif maker animation animated slideshow jpg to gif png to gif frames", load: () => import("./images-to-gif"),
  },
  {
    id: "image-to-svg", name: "Image to SVG", group: "image", topic: "export", accepts: IMAGE, multiple: true, icon: <Polyline />,
    description: "Turn a logo or drawing into an SVG that stays sharp at any size.",
    keywords: "vectorize vector trace png to svg jpg to svg logo convert", load: () => import("./image-to-svg"),
  },
  {
    id: "image-color-picker", name: "Image color picker", group: "image", topic: "export", accepts: IMAGE, multiple: false, icon: <PaletteOutlined />,
    description: "Pick any color from a picture, or get its main colors, as HEX, RGB or HSL.",
    keywords: "palette eyedropper hex rgb hsl color code extract colours css", load: () => import("./image-color-picker"),
  },
  {
    id: "favicon-generator", name: "Favicon generator", group: "image", topic: "export", accepts: IMAGE, multiple: false, icon: <AppsOutlined />,
    description: "Turn one picture into every icon a website or web app needs.",
    keywords: "favicon ico app icon apple touch android manifest website png", load: () => import("./favicon-generator"),
  },
  {
    id: "remove-metadata", name: "Remove photo details", group: "image", topic: "improve", accepts: IMAGE, multiple: true, asIs: true, icon: <ShieldOutlined />,
    description: "Take the location, camera and date out of photos.",
    keywords: "exif gps metadata privacy location", load: () => import("./remove-metadata"),
  },
  {
    id: "trim-audio", name: "Trim audio", group: "audio", topic: "cut", accepts: AUDIO, multiple: true, icon: <CutOutlined />,
    description: "Keep the best part of a song or recording, cut a part out, or make a ringtone.",
    keywords: "cut mp3 cutter ringtone maker shorten clip iphone m4r audio music", load: () => import("./trim-audio"),
  },
  {
    id: "join-audio", name: "Join audio", group: "audio", topic: "cut", accepts: AUDIO, multiple: true, icon: <Merge />,
    description: "Put songs and recordings one after the other, with a crossfade or a pause between them.",
    keywords: "merge combine mp3 joiner crossfade append music", load: () => import("./join-audio"),
  },
  {
    id: "convert-audio", name: "Convert audio", group: "audio", topic: "files", accepts: AUDIO, multiple: true, icon: <SwapHoriz />,
    description: "Turn MP3, WAV, M4A, FLAC, OGG and more into the format you need.",
    keywords: "converter mp3 wav m4a aac flac ogg opus format change music", load: () => import("./convert-audio"),
  },
  {
    id: "compress-audio", name: "Compress audio", group: "audio", topic: "files", accepts: AUDIO, multiple: true, icon: <CloseFull />,
    description: "Make audio files smaller, by quality or down to a file size.",
    keywords: "reduce size shrink smaller bitrate mb mp3 email whatsapp music", load: () => import("./compress-audio"),
  },
  {
    id: "change-volume", name: "Change volume", group: "audio", topic: "sound", accepts: AUDIO, multiple: true, icon: <VolumeOutlined />,
    description: "Make a sound louder or quieter, or give many files the same loudness.",
    keywords: "louder quieter booster normalize loudness gain lufs increase amplify mp3 music", load: () => import("./change-volume"),
  },
  {
    id: "change-speed", name: "Change speed", group: "audio", topic: "sound", accepts: AUDIO, multiple: true, icon: <GaugeOutlined />,
    description: "Play audio faster or slower, with the same pitch or like a tape.",
    keywords: "tempo slow down speed up faster slower bpm nightcore slowed time stretch mp3 music", load: () => import("./change-speed"),
  },
  {
    id: "change-pitch", name: "Change pitch", group: "audio", topic: "sound", accepts: AUDIO, multiple: true, icon: <MusicOutlined />,
    description: "Move a song to another key, or make a voice higher or deeper, at the same speed.",
    keywords: "key transpose semitones tune higher lower voice changer mp3 music", load: () => import("./change-pitch"),
  },
  {
    id: "fade-audio", name: "Fade in and out", group: "audio", topic: "cut", accepts: AUDIO, multiple: true, icon: <Contrast />,
    description: "Let a sound begin and end softly.",
    keywords: "fade audio fading smooth start end mp3 music", load: () => import("./fade-audio"),
  },
  {
    id: "extract-audio", name: "Extract audio from video", group: "video", topic: "clip", accepts: AUDIO, multiple: true, icon: <MovieOutlined />,
    only: VIDEOS, otherwise: "convert-audio", copiesLong: true,
    description: "Save the sound of an MP4, MOV or WebM video as an audio file.",
    keywords: "video to mp3 mp4 mov webm sound rip music", load: () => import("./extract-audio"),
  },
  {
    id: "screen-recorder", name: "Screen recorder", group: "video", topic: "record", accepts: [], multiple: false, icon: <ScreenShareOutlined />,
    description: "Record your screen, a window or a tab, with your microphone and the sound of the computer.",
    keywords: "screen capture video record desktop tutorial microphone webm mp4 clip", load: () => import("./screen-recorder"),
  },
  {
    id: "trim-video", name: "Trim video", group: "video", topic: "clip", accepts: AUDIO, multiple: false, icon: <CutOutlined />, only: VIDEOS, video: true,
    description: "Cut the start and the end off a video in seconds, without losing quality.",
    keywords: "cut shorten clip mp4 mov webm mkv crop length video cutter", load: () => import("./trim-video"),
  },
  {
    id: "mute-video", name: "Mute video", group: "video", topic: "clip", accepts: AUDIO, multiple: true, icon: <MuteOutlined />, only: VIDEOS, video: true,
    description: "Remove the sound from MP4, MOV and WebM videos. The picture stays exactly as it is.",
    keywords: "remove audio sound silent no volume mp4 mov webm mkv", load: () => import("./mute-video"),
  },
  {
    id: "voice-recorder", name: "Voice recorder", group: "audio", topic: "studio", accepts: AUDIO, multiple: true, icon: <MicOutlined />,
    description: "Record your voice with the microphone, cut it, and save it as MP3 or WAV.",
    keywords: "microphone record audio dictaphone memo mp3 online", load: () => import("./voice-recorder"),
  },
  {
    id: "remove-silence", name: "Remove silence", group: "audio", topic: "cut", accepts: AUDIO, multiple: true, icon: <MuteOutlined />,
    description: "Take the pauses out of a recording, all at once.",
    keywords: "silence remover pauses gaps podcast quiet shorten audio", load: () => import("./remove-silence"),
  },
  {
    id: "split-audio", name: "Split audio", group: "audio", topic: "cut", accepts: AUDIO, multiple: true, icon: <Split />,
    description: "Cut one file into several: where you want, into equal parts, or at every silence.",
    keywords: "divide parts chapters separate mp3 splitter cue music", load: () => import("./split-audio"),
  },
  {
    id: "reverse-audio", name: "Reverse audio", group: "audio", topic: "sound", accepts: AUDIO, multiple: true, icon: <FastRewindOutlined />,
    description: "Play a sound backwards.",
    keywords: "backwards reverse mp3 effect music", load: () => import("./reverse-audio"),
  },
  {
    id: "mix-audio", name: "Mix audio", group: "audio", topic: "studio", accepts: AUDIO, multiple: true, icon: <LayersOutlined />,
    description: "Play several sounds at the same time, such as a voice over music.",
    keywords: "overlay voice over background music layer combine karaoke mp3", load: () => import("./mix-audio"),
  },
  {
    id: "equalizer", name: "Equalizer and bass boost", group: "audio", topic: "sound", accepts: AUDIO, multiple: true, icon: <TuneOutlined />,
    description: "Get more bass, clearer voices or brighter music, with ten bands.",
    keywords: "eq bass booster treble frequency audio mp3 music", load: () => import("./equalizer"),
  },
  {
    id: "stereo-to-mono", name: "Stereo to mono", group: "audio", topic: "sound", accepts: AUDIO, multiple: true, icon: <HeadphonesOutlined />,
    description: "Play the same in both ears, from both channels or only one of them.",
    keywords: "channel left right one ear audio mp3", load: () => import("./stereo-to-mono"),
  },
  {
    id: "song-details", name: "Edit song details", group: "audio", topic: "files", accepts: AUDIO, multiple: true, icon: <AlbumOutlined />,
    only: ["mp3", "m4a", "wav", "flac", "ogg"],
    description: "Change the title, artist, album and cover of a song. The sound is not touched.",
    keywords: "id3 tag editor metadata mp3 cover art artist album title music", load: () => import("./song-details"),
  },
  {
    id: "bpm-key", name: "Find BPM and key", group: "audio", topic: "studio", accepts: AUDIO, multiple: true, icon: <TimerOutlined />,
    description: "See how fast a song is, its key, and how loud it is.",
    keywords: "tempo beats per minute detector analyzer camelot dj loudness lufs music", load: () => import("./bpm-key"),
  },
  {
    id: "waveform-picture", name: "Waveform picture", group: "audio", topic: "studio", accepts: AUDIO, multiple: true, icon: <BarChartOutlined />,
    description: "Turn a sound into a picture of its wave, as PNG or SVG.",
    keywords: "sound wave image generator art visualizer audio", load: () => import("./waveform-picture"),
  },
  {
    id: "json-formatter", name: "JSON formatter", group: "code", topic: "data", accepts: [], multiple: false, icon: <DataObject />,
    description: "Make JSON easy to read, put it on one line, and find the exact place of a mistake.",
    keywords: "beautify pretty print minify validate validator lint parse viewer sort keys", load: () => import("./json-formatter"),
  },
  {
    id: "base64-encode-decode", name: "Base64 encode and decode", group: "code", topic: "data", accepts: [], multiple: false, icon: <Code />,
    description: "Turn text or any file into Base64, and back into what it was.",
    keywords: "encoder decoder convert data url uri image string", load: () => import("./base64-encode-decode"),
  },
  {
    id: "jwt-decoder", name: "JWT decoder", group: "code", topic: "data", accepts: [], multiple: false, icon: <KeyOutlined />,
    description: "Read the header and payload of a JSON Web Token, and see when it expires. It does not check the signature.",
    keywords: "json web token bearer claims parse debug", load: () => import("./jwt-decoder"),
  },
  {
    id: "regex-tester", name: "Regex tester", group: "code", topic: "data", accepts: [], multiple: false, icon: <DataArray />,
    description: "Try a regular expression on your text, see every match and group, and replace them.",
    keywords: "regexp regular expression pattern match find replace javascript", load: () => import("./regex-tester"),
  },
  {
    id: "password-generator", name: "Password generator", group: "code", topic: "secrets", accepts: [], multiple: false, icon: <PasswordOutlined />,
    description: "Make strong, random passwords and PINs. They are never stored or sent.",
    keywords: "random secure strong pin maker create", load: () => import("./password-generator"),
  },
  {
    id: "hash-generator", name: "Hash generator", group: "code", topic: "secrets", accepts: [], multiple: false, icon: <Fingerprint />,
    description: "Work out the SHA-256, SHA-512 or MD5 checksum of a text or file, and compare it with the one you were given.",
    keywords: "checksum sha1 sha256 sha512 sha384 md5 digest verify file integrity", load: () => import("./hash-generator"),
  },
  {
    id: "diff-checker", name: "Diff checker", group: "code", topic: "versions", accepts: [], multiple: false, icon: <DiffOutlined />,
    description: "Compare two versions of code or text, and see every line and word that changed.",
    keywords: "compare code text difference changes side by side lines files git source json", load: () => import("./diff-checker"),
  },
  {
    id: "qr-code-generator", name: "QR code generator", group: "code", topic: "qr", accepts: [], multiple: false, icon: <QrCodeOutlined />,
    description: "Make a QR code for a link, a Wi-Fi network or a UPI payment, and save it as PNG or SVG.",
    keywords: "create maker barcode url wifi upi payment gpay phonepe paytm text", load: () => import("./qr-code-generator"),
  },
  {
    id: "qr-code-scanner", name: "QR code scanner", group: "code", topic: "qr", accepts: IMAGE, multiple: true, asIs: true, camera: true, icon: <CenterFocusOutlined />,
    description: "Read the QR codes in a photo or screenshot, and see what they say before you open anything.",
    keywords: "scan reader decode from image picture screenshot wifi upi link", load: () => import("./qr-code-scanner"),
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

/** The color of each group, in the words of UIReload. */
export const TONES = { pdf: "primary", image: "secondary", audio: "info", video: "warning", code: "success" } as const satisfies Record<ToolGroup, string>;

export const GROUPS = ["pdf", "image", "audio", "video", "code"] as const satisfies readonly ToolGroup[];
/** In the order of the sections of their page. */
export const toolsOf = (group: ToolGroup): readonly ToolMeta[] => TOPICS[group].flatMap((topic) => TOOLS.filter((tool) => tool.topic === topic));
/** The page with all tools of a group. */
export const groupPath = (group: ToolGroup): string => `/${group}/`;

/** Whether a tool can work on a file. */
export const canOpen = (tool: ToolMeta, kind: InputKind): boolean => tool.accepts.includes(groupOf(kind)) && (!tool.only || tool.only.includes(kind));

/** Tools that take all of these files at once. */
export function toolsFor(groups: readonly FileGroup[]): readonly ToolMeta[] {
  if (!groups.length) return [];
  return TOOLS.filter((tool) => groups.every((group) => tool.accepts.includes(group)) && (groups.length === 1 || tool.multiple));
}
