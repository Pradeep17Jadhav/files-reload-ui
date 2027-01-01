import { Link } from "uireload/components/link";
import { OWNER } from "./owner";

/** The address to write to, which can also be read and copied. */
export const MailLink = () => <Link href={`mailto:${OWNER.email}`}>{OWNER.email}</Link>;
