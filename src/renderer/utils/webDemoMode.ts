/**
 * webDemoMode.ts — Detects lightweight online browser demo mode (GitHub Pages)
 * vs full native Electron Windows desktop mode.
 */

export function isWebDemoMode(): boolean {
  if (typeof window === 'undefined') return false;

  // Never treat Electron desktop runtime as browser demo
  if ((window as unknown as { electronAPI?: unknown }).electronAPI) {
    return false;
  }

  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    if (metaEnv?.MODE === 'demo' || metaEnv?.VITE_WEB_DEMO === 'true') {
      return true;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      return true;
    }
    if (window.location.pathname.includes('/demo')) {
      return true;
    }
  } catch {
    // ignore
  }

  return false;
}
