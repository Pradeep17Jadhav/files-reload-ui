import type { ReactNode } from "react";
import { Text } from "uireload/components/text";

/** A page to read. */
export function TextPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="page prose">
      <Text variant="h1" size="2xl">{title}</Text>
      {children}
    </article>
  );
}

export const Heading = ({ children }: { children: ReactNode }) => <Text variant="h2" size="lg">{children}</Text>;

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
