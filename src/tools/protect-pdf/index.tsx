import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { PasswordField } from "uireload/components/password-field";
import { PdfViewer } from "../../components/pdf/PdfViewer";
import { Workspace } from "../../components/workspace/Workspace";
import { T } from "../../text/en";
import { runPdf } from "../../workers/clients";
import { pdfOut, type ToolProps } from "../shared";

const t = T.tool.protect;

export default function ProtectPdf({ tool }: ToolProps) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [version, setVersion] = useState(0); // Stands for the password, which stays out of every key and record.
  const differ = again !== "" && again !== password;
  return (
    <Workspace
      tool={tool}
      runLabel={t.run}
      optionsKey={String(version)}
      blocked={() => (!password ? t.none : again !== password ? t.differ : null)}
      stage={({ active }) => <PdfViewer key={active!.work.id} file={active!.work.file} sizes={active!.pdf!.sizes} />}
      options={() => (
        <>
          <PasswordField fullWidth label={t.password} autoComplete="new-password" showStrength value={password}
            onValueChange={(value) => { setPassword(value); setVersion((now) => now + 1); }} />
          <PasswordField fullWidth label={t.again} autoComplete="new-password" value={again} invalid={differ} helperText={differ ? t.differ : undefined} onValueChange={setAgain} />
          <Callout tone="warning">{t.warning}</Callout>
        </>
      )}
      each={async (entry, context) => [
        pdfOut(entry, "protected", await runPdf<Blob>("protect", { file: entry.work.file, password }, { ...context, size: entry.work.size })),
      ]}
    />
  );
}
