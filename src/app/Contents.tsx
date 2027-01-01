import { Link } from "uireload/components/link";
import { T } from "../text/en";

/** Links to the parts of a long page. Each `id` is that of a `Heading`. */
export const Contents = ({ parts }: { parts: readonly { id: string; title: string }[] }) => (
  <nav className="contents" aria-label={T.footer.contents}>
    {parts.map(({ id, title }) => <Link key={id} href={`#${id}`} underline="hover">{title}</Link>)}
  </nav>
);
