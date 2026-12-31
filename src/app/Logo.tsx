/** A page with a folded corner, and an arrow that turns back into itself. The same drawing is in public/icon.svg. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#b80f6e" />
      <path d="M8 8a2 2 0 0 1 2-2h8l6 6v12a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#fff" />
      <path d="M18 6l6 6h-4a2 2 0 0 1-2-2z" fill="#ffb31a" />
      <path d="M20.4 18.6a4.4 4.4 0 1 1-1.5-3.3" fill="none" stroke="#b80f6e" strokeWidth="2" strokeLinecap="round" />
      <path d="M19.4 12.6v3.2h-3.2" fill="none" stroke="#b80f6e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
