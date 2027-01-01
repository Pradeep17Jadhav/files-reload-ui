import type { AnchorHTMLAttributes, MouseEvent } from "react";

type Go = (path: string) => void;
let go: Go = (path) => window.location.assign(path);
export function setNavigator(next: Go): void {
  go = next;
}
export const navigate: Go = (path) => go(path);

/** A real link that changes the page without loading the site again. */
export function RouterLink({ href = "", onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const click = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (event.defaultPrevented || !plain || !href.startsWith("/") || rest.target || (href.includes("#") && href.startsWith(window.location.pathname + "#"))) return;
    event.preventDefault();
    navigate(href);
  };
  return <a href={href} onClick={click} {...rest} />;
}
