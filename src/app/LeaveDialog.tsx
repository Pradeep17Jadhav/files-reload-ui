import { ConfirmDialog } from "uireload/components/confirm-dialog";
import { T } from "../text/en";

export default function LeaveDialog({ onStay, onLeave }: { onStay(): void; onLeave(): void }) {
  return (
    <ConfirmDialog
      open
      tone="warning"
      title={T.leave.title}
      description={T.leave.text}
      confirmLabel={T.leave.confirm}
      cancelLabel={T.leave.cancel}
      initialFocus="cancel"
      onConfirm={onLeave}
      onCancel={onStay}
    />
  );
}
