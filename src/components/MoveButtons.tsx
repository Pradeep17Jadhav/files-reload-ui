import { announce } from "uireload";
import { IconButton } from "uireload/components/icon-button";
import ArrowLeft from "uireload/icons/ArrowLeft";
import ArrowRight from "uireload/icons/ArrowRight";
import { T } from "../text/en";

interface Props {
  /** The name of what is moved. */
  name: string;
  /** Says the name in the buttons, where there are several pairs of them. */
  named?: boolean;
  index: number;
  count: number;
  onMove(to: number): void;
}

/** One place earlier or later, for everyone who does not drag. */
export function MoveButtons({ name, named = false, index, count, onMove }: Props) {
  const button = (label: string, to: number, icon: React.ReactNode) => {
    const text = named ? `${label}: ${name}` : label;
    return (
      <IconButton size="sm" aria-label={text} title={text} disabled={to < 0 || to >= count}
        onClick={() => { onMove(to); announce(T.pages.movedTo(name, to + 1, count)); }}>{icon}</IconButton>
    );
  };
  return <>{button(T.pages.earlier, index - 1, <ArrowLeft />)}{button(T.pages.later, index + 1, <ArrowRight />)}</>;
}
