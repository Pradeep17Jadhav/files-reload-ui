import { useState, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { Collapse } from "uireload/components/collapse";
import ChevronDown from "uireload/icons/ChevronDown";
import ChevronUp from "uireload/icons/ChevronUp";

interface Props {
  /** What the button says while they are hidden, and while they are shown. */
  more: string;
  less: string;
  /** Something in it is not as usual, which should be seen. It counts until the button is pressed. */
  inUse?: boolean;
  children: ReactNode;
}

/** Options that few people need, behind a button. */
export function MoreOptions({ more, less, inUse = false, children }: Props) {
  const [asked, setAsked] = useState<boolean | null>(null);
  const open = asked ?? inUse;
  return (
    <>
      <Button size="sm" variant="ghost" className="more-options" aria-expanded={open} endIcon={open ? <ChevronUp /> : <ChevronDown />} onClick={() => setAsked(!open)}>{open ? less : more}</Button>
      <Collapse in={open} unmountOnExit><div className="options">{children}</div></Collapse>
    </>
  );
}
