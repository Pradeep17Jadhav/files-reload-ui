import type { ReactNode } from "react";
import { EmptyState, type EmptyStateProps } from "uireload/components/empty-state";
import { Pagination } from "uireload/components/pagination";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { T } from "../text/en";
import { useCanZoom, ZoomBar } from "./Zoom";

interface StageFigureProps {
  children: ReactNode;
  /** A newer version is on its way. */
  busy?: boolean;
  /** Below it, such as a `Pager`. */
  caption?: ReactNode;
  /** Buttons that zoom the view. Not where zooming always does something else. */
  zoom?: boolean;
}

/** What a tool shows large: a picture, a page or something to work on. */
export function StageFigure({ children, busy = false, caption, zoom = true }: StageFigureProps) {
  const zooms = useCanZoom() && zoom;
  return (
    <figure className="preview" aria-busy={busy}>
      {children}
      {busy && <Spinner className="preview-spinner" size="sm" />}
      {(caption || zooms) && <Stack as="figcaption" direction="row" wrap spacing={1.5} alignItems="center" justifyContent="center">{caption}{zooms && <ZoomBar />}</Stack>}
    </figure>
  );
}

/** Words in the place of a preview that is not there, or not yet. */
export function StageNote({ busy = false, ...note }: Omit<EmptyStateProps, "className"> & { busy?: boolean }) {
  return <EmptyState className="stage-empty" {...(busy ? { media: <Spinner /> } : {})} {...note} />;
}

/** Under a preview that could not be made. */
export const PreviewFailed = () => <Text as="span" size="sm" tone="danger">{T.preview.failed}</Text>;

/** Turns the pages of something that is shown one at a time, counted from 0. */
export function Pager({ count, page, onPage, label }: { count: number; page: number; onPage(page: number): void; label?: string }) {
  return <Pagination size="sm" layout="compact" pageCount={count} page={page} onPageChange={onPage} {...(label ? { "aria-label": label } : {})} />;
}
