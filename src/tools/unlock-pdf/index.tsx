import { EmptyState } from "uireload/components/empty-state";
import { PasswordField } from "uireload/components/password-field";
import LockOutlined from "uireload/icons/LockOutlined";
import { useSecret } from "../../components/hooks";
import { pdfOut } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.unlock;

export default function UnlockPdf({ tool }: ToolProps) {
  const password = useSecret();
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      settings={password.version}
      blocked={() => (password.value ? null : t.none)}
      stage={() => <EmptyState className="stage-empty" icon={<LockOutlined />} title={t.locked} description={t.lockedHelp} />}
      options={() => <PasswordField fullWidth label={t.password} autoComplete="off" helperText={t.help} value={password.value} onValueChange={password.set} />}
      each={async (entry, run) => [pdfOut(entry, "unlocked", await runPdf("unlock", { file: entry.work.file, password: password.value }, run))]}
    />
  );
}
