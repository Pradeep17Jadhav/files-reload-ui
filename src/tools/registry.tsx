import type { ComponentType, ReactNode } from "react";
import CloseFull from "uireload/icons/CloseFull";
import Crop from "uireload/icons/Crop";
import DeleteOutlined from "uireload/icons/DeleteOutlined";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import FormatListNumbered from "uireload/icons/FormatListNumbered";
import GridViewOutlined from "uireload/icons/GridViewOutlined";
import ImageOutlined from "uireload/icons/ImageOutlined";
import LockOpenOutlined from "uireload/icons/LockOpenOutlined";
import LockOutlined from "uireload/icons/LockOutlined";
import Merge from "uireload/icons/Merge";
import OpenFull from "uireload/icons/OpenFull";
import Refresh from "uireload/icons/Refresh";
import RoundedRectangleOutlined from "uireload/icons/RoundedRectangleOutlined";
import ShieldOutlined from "uireload/icons/ShieldOutlined";
import Split from "uireload/icons/Split";
import StampOutlined from "uireload/icons/StampOutlined";
import SwapHoriz from "uireload/icons/SwapHoriz";
import LayersOutlined from "uireload/icons/LayersOutlined";

export type FileGroup = "pdf" | "image";

export interface ToolMeta {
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
  load(): Promise<{ default: ComponentType<{ tool: ToolMeta }> }>;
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
    id: "organize-pdf", name: "Organize PDF", group: "pdf", accepts: PDF, multiple: false, icon: <GridViewOutlined />,
    description: "Reorder, turn and delete pages, or add blank ones.",
    keywords: "sort arrange reorder move pages blank", load: () => import("./organize-pdf"),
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
    id: "images-to-pdf", name: "Images to PDF", group: "pdf", accepts: IMAGE, multiple: true, icon: <ImageOutlined />,
    description: "Turn JPG, PNG and other pictures into a PDF, one per page.",
    keywords: "jpg to pdf png photo convert", load: () => import("./images-to-pdf"),
  },
  {
    id: "pdf-to-images", name: "PDF to images", group: "pdf", accepts: PDF, multiple: true, icon: <FileTextOutlined />,
    description: "Save every page of a PDF as a JPG, PNG or WebP picture.",
    keywords: "pdf to jpg png webp convert export dpi", load: () => import("./pdf-to-images"),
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
    id: "protect-pdf", name: "Protect PDF", group: "pdf", accepts: PDF, multiple: true, icon: <LockOutlined />,
    description: "Lock a PDF with a password and strong AES-256 encryption.",
    keywords: "password encrypt lock secure", load: () => import("./protect-pdf"),
  },
  {
    id: "unlock-pdf", name: "Unlock PDF", group: "pdf", accepts: PDF, multiple: true, icon: <LockOpenOutlined />,
    description: "Remove the password from a PDF, if you know it.",
    keywords: "password decrypt remove", load: () => import("./unlock-pdf"),
  },
  {
    id: "compress-image", name: "Compress image", group: "image", accepts: IMAGE, multiple: true, icon: <CloseFull />,
    description: "Make pictures smaller by quality, or down to a size such as 50 KB.",
    keywords: "reduce size shrink smaller optimize jpg png webp kb photo", load: () => import("./compress-image"),
  },
  {
    id: "convert-image", name: "Convert image", group: "image", accepts: IMAGE, multiple: true, icon: <SwapHoriz />,
    description: "Change pictures between JPG, PNG, WebP, AVIF, GIF, BMP, TIFF and ICO.",
    keywords: "to jpg from jpg jpeg heic svg icon favicon format", load: () => import("./convert-image"),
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
