import type { ReactNode } from "react";
import { Text } from "uireload/components/text";
import { T } from "../text/en";

/** A page to read. Legal ones say when they were `changed`. */
export function TextPage({ title, changed = false, children }: { title: string; changed?: boolean; children: ReactNode }) {
  return (
    <article className="page prose">
      <Text variant="h1" size="2xl">{title}</Text>
      {changed && <Text size="sm" tone="muted">{T.footer.changed}</Text>}
      {children}
    </article>
  );
}

/** `id` is for links to this part. */
export const Heading = ({ id, children }: { id?: string; children: ReactNode }) => <Text variant="h2" size="lg" {...(id ? { id } : {})}>{children}</Text>;

/** A few words in the place of a page, with a way out. */
export function MessagePage({ title, text, action, urgent = false }: { title: string; text: string; action: ReactNode; urgent?: boolean }) {
  return (
    <div className="page narrow" {...(urgent ? { role: "alert" } : {})}>
      <Text variant="h1" size="2xl">{title}</Text>
      <p>{text}</p>
      {action}
    </div>
  );
}
