import { css } from "lit";

export const controlStyles = css`
  input {
    font: inherit;
    color: inherit;
    background: var(--kx-color-surface-panel);
    height: var(--kx-size-control-height-md);
    padding: 0 var(--kx-space-control-inset-inline);
    border: var(--kx-border-width-default) solid var(--kx-color-border-control);
    border-radius: var(--kx-radius-control);
  }

  input:focus-visible {
    outline: var(--kx-focus-ring-width) solid var(--kx-color-border-focus);
    outline-offset: var(--kx-focus-ring-offset);
  }
`;
