// Must be evaluated before the polyfill, which fills in `window.customElements`.
export const nativeRegistry = Boolean(window.customElements);
