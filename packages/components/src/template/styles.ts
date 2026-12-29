import { css } from "lit";

// Semantic tokens only. Keep the :host rules and the focus ring in every component.
export const styles = css`
  :host {
    display: inline-grid;
  }

  :host([hidden]) {
    display: none;
  }

  button {
    place-self: stretch;
    min-width: var(--kx-size-target-min);
    min-height: var(--kx-size-control-height-md);
    padding: 0 var(--kx-space-control-inset-inline);
    font-family: var(--kx-typography-label-font-family);
    font-size: var(--kx-typography-label-font-size);
    font-weight: var(--kx-typography-label-font-weight);
    line-height: var(--kx-typography-label-line-height);
    color: var(--kx-color-action-secondary-foreground-default);
    background: var(--kx-color-action-secondary-background-default);
    border: var(--kx-border-width-default) solid var(--kx-color-action-secondary-border-default);
    border-radius: var(--kx-radius-control);
    cursor: pointer;
  }

  button[aria-pressed="true"] {
    background: var(--kx-color-interaction-selected);
  }

  button:disabled {
    color: var(--kx-color-action-secondary-foreground-disabled);
    background: var(--kx-color-action-secondary-background-disabled);
    border-color: var(--kx-color-action-secondary-border-disabled);
    cursor: default;
  }

  button:focus-visible {
    outline: var(--kx-focus-ring-width) solid var(--kx-color-border-focus);
    outline-offset: var(--kx-focus-ring-offset);
  }
`;
