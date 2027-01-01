/** Sent with every file. `connect-src 'self'` is the promise of this site: the browser itself stops data going elsewhere. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  // Components set sizes and positions through style attributes.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  // Videos and recordings that are played before they are saved.
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

export const HEADERS = {
  "Content-Security-Policy": POLICY,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(self), display-capture=(self), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};
