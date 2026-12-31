import { Link } from "uireload/components/link";
import LockFilled from "uireload/icons/LockFilled";
import { T } from "../text/en";

/** The promise in a few words, on every tool. It opens in a tab of its own, since leaving the page would drop the chosen files. */
export const PrivacyBadge = () => (
  <Link href="/privacy/" target="_blank" underline="none" className="privacy-badge" aria-label={T.promise.badgeName}><LockFilled />{T.promise.badge}</Link>
);
