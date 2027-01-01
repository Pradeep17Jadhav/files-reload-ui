import type { ReactNode } from "react";
import FileTextOutlined from "uireload/icons/FileTextOutlined";
import ImageOutlined from "uireload/icons/ImageOutlined";
import MusicOutlined from "uireload/icons/MusicOutlined";
import MovieOutlined from "uireload/icons/MovieOutlined";
import QrCodeOutlined from "uireload/icons/QrCodeOutlined";
import type { ToolGroup } from "../tools/registry";

export const GROUP_ICONS: Record<ToolGroup, ReactNode> = { pdf: <FileTextOutlined />, image: <ImageOutlined />, audio: <MusicOutlined />, video: <MovieOutlined />, code: <QrCodeOutlined /> };
