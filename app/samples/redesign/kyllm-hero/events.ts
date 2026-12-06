/** Opens the KYLLM sheet from anywhere on the page, optionally with `q` in its composer, ready to send. */
export const KYLLM_OPEN = "kyllm:open";
export const openKyllm = (q?: string) => window.dispatchEvent(new CustomEvent(KYLLM_OPEN, { detail: { q } }));
