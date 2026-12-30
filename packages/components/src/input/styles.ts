import { css } from "lit";

// Semantic tokens only.
export const styles = css`
  :host {
    display: inline-grid;
  }

  :host([hidden]) {
    display: none;
  }

  input {
    box-sizing: border-box;
    width: 100%;
    min-width: var(--kx-size-target-min);
    min-height: var(--kx-size-control-height-md);
    margin: 0;
    padding: 0 var(--kx-space-control-inset-inline);
    font-family: var(--kx-typography-body-font-family);
    font-size: var(--kx-typography-body-font-size);
    font-weight: var(--kx-typography-body-font-weight);
    line-height: var(--kx-typography-body-line-height);
    color: var(--kx-color-text-primary);
    background: var(--kx-color-surface-panel);
    border: var(--kx-border-width-default) solid var(--kx-color-border-control);
    border-radius: var(--kx-radius-control);
  }

  input::placeholder {
    color: var(--kx-color-text-secondary);
  }

  input:read-only {
    background: var(--kx-color-surface-sunken);
  }

  input:disabled {
    color: var(--kx-color-text-disabled);
    background: var(--kx-color-surface-sunken);
    border-color: var(--kx-color-border-subtle);
  }

  input:focus-visible {
    outline: var(--kx-focus-ring-width) solid var(--kx-color-border-focus);
    outline-offset: var(--kx-focus-ring-offset);
  }

  :host([size="sm"]) input {
    min-height: var(--kx-size-control-height-sm);
  }

  :host([size="lg"]) input {
    min-height: var(--kx-size-control-height-lg);
  }
`;
