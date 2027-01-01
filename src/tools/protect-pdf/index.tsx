import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { PasswordField } from "uireload/components/password-field";
import { useSecret } from "../../components/hooks";
import { PdfTool } from "../../components/pdf/PdfTool";
import { TOOL } from "../../text/tools";
import { runPdf } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.protect;

export default function ProtectPdf({ tool }: ToolProps) {
  const password = useSecret();
  const [again, setAgain] = useState("");
  const differ = again !== password.value;
  return (
    <PdfTool
      tool={tool}
      runLabel={t.run}
      suffix="protected"
      settings={password.version}
      blocked={() => (!password.value ? t.none : differ ? t.differ : null)}
      make={({ work: { file } }, run) => runPdf("protect", { file, password: password.value }, run)}
      options={() => (
        <>
          <PasswordField fullWidth label={t.password} autoComplete="new-password" showStrength value={password.value} onValueChange={password.set} />
          <PasswordField fullWidth label={t.again} autoComplete="new-password" value={again} invalid={again !== "" && differ} helperText={again !== "" && differ ? t.differ : undefined} onValueChange={setAgain} />
          <Callout tone="warning">{t.warning}</Callout>
        </>
      )}
    />
  );
}
