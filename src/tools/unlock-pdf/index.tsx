import { useState } from "react";
import { EmptyState } from "uireload/components/empty-state";
import { PasswordField } from "uireload/components/password-field";
import LockOutlined from "uireload/icons/LockOutlined";
import { Workspace } from "../../components/workspace/Workspace";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

const t = T.tool.unlock;

export default function UnlockPdf({ tool }: ToolProps) {
  const [password, setPassword] = useState("");
  const [version, setVersion] = useState(0); // Stands for the password, which stays out of every key and record.
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      wantsProtected
      optionsKey={String(version)}
      blocked={() => (password ? null : t.none)}
      stage={() => <EmptyState className="stage-empty" icon={<LockOutlined />} title={t.locked} description={t.lockedHelp} />}
      options={() => (
        <PasswordField fullWidth label={t.password} autoComplete="off" helperText={t.help} value={password} 
          onValueChange={(value) => { setPassword(value); setVersion((now) => now + 1); }} />
      )}
      each={async (entry, context) => [
        pdfOut(entry, "unlocked", await runPdf<Blob>("unlock", { file: entry.work.file, password }, { ...context, size: entry.work.size })),
      ]}
    />
  );
}
