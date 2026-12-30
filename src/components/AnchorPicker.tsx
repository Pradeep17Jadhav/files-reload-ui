import { useId, type KeyboardEvent } from "react";
import type { Anchor } from "../engines/image/types";
import { T } from "../text/en";

const ANCHORS: Anchor[] = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];

/** Nine places on a small page. */
export function AnchorPicker({ value, onChange, disabled = false }: { value: Anchor; onChange(anchor: Anchor): void; disabled?: boolean }) {
  const name = useId();
  // The browser moves through radio buttons in one line. Up and down should follow the picture.
  const move = (event: KeyboardEvent) => {
    const step = event.key === "ArrowUp" ? -3 : event.key === "ArrowDown" ? 3 : 0;
    if (!step) return;
    event.preventDefault();
    const next = ANCHORS[ANCHORS.indexOf(value) + step];
    if (!next) return;
    onChange(next);
    (event.currentTarget.querySelector(`[value="${next}"]`) as HTMLInputElement | null)?.focus();
  };
  return (
    <fieldset className="anchors" disabled={disabled} onKeyDown={move}>
      <legend>{T.anchor.label}</legend>
      <div className="anchor-grid">
        {ANCHORS.map((anchor) => (
          <label key={anchor} title={T.anchor.names[anchor]}>
            <input type="radio" name={name} value={anchor} checked={value === anchor} onChange={() => onChange(anchor)} aria-label={T.anchor.names[anchor]} />
            <span />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
