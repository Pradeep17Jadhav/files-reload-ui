/** A page whose corner turns back into itself. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--uir-primary)" />
      <path d="M10 8h8l5 5v4" fill="none" stroke="var(--uir-primary-contrast)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 24H10V13" fill="none" stroke="var(--uir-primary-contrast)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.5 20.5 23 24l-3.500 3.500" fill="none" stroke="var(--uir-primary-contrast)" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
