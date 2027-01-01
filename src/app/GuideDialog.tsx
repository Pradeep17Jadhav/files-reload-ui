import { Dialog } from "uireload/components/dialog";
import type { Guide } from "../tools/guide";
import { GuideText } from "./ToolGuide";

/** The guide in front of a tool that is in use, so that nothing of the work moves. */
export default function GuideDialog({ name, guide, onClose }: { name: string; guide: Guide; onClose(): void }) {
  return (
    <Dialog open size="lg" title={name} showCloseButton fullScreenBelow="sm" onOpenChange={(open) => { if (!open) onClose(); }}>
      <div className="guide"><GuideText guide={guide} /></div>
    </Dialog>
  );
}
