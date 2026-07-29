/**
 * Filters out a small set of known-benign third-party console warnings that we
 * cannot fix in our own code.
 *
 * Currently: react-three-fiber 9.6.x constructs `THREE.Clock` internally for its
 * render loop, and three 0.185 has deprecated `THREE.Clock` in favour of
 * `THREE.Timer`. The warning is harmless and outside our control until R3F
 * migrates, so we drop just that message. Every other warning passes through
 * untouched. The patch installs once and only in the browser.
 */
let installed = false;

const SUPPRESSED = ['THREE.Clock: This module has been deprecated'];

export function suppressKnownWarnings(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const original = console.warn.bind(console);
  console.warn = (...args: unknown[]) => {
    const first = args[0];
    if (typeof first === 'string' && SUPPRESSED.some((msg) => first.includes(msg))) {
      return;
    }
    original(...args);
  };
}
