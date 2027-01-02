/** A page drawn as an open loop, with its folded corner in the gap. The same drawing is in public/icon.svg, and public/share.png shows it too. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 100 100" width="30" height="30" strokeLinejoin="round" aria-hidden="true">
      <rect width="100" height="100" rx="28" fill="#b80f6e" />
      <path d="M47 20H29a10 10 0 0 0-10 10v41a10 10 0 0 0 10 10h41a10 10 0 0 0 10-10V53H67v12a3 3 0 0 1-3 3H35a3 3 0 0 1-3-3V36a3 3 0 0 1 3-3h12z" fill="#fff" stroke="#fff" strokeWidth="4" />
      <path d="M57 20v23h23z" fill="#ffb31a" stroke="#ffb31a" strokeWidth="5" />
    </svg>
  );
}
