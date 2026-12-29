import { css, unsafeCSS } from "lit";

// Secondary is the unqualified rule, so an unknown variant falls back to it.
const base = css`
  /* A grid, so the button fills the host when a layout stretches it. */
  :host {
    display: inline-grid;
  }

  :host([hidden]) {
    display: none;
  }

  button {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    place-self: stretch;
    gap: var(--kx-space-control-gap);
    width: 100%;
    min-width: var(--kx-size-target-min);
    min-height: var(--kx-size-control-height-md);
    margin: 0;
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
    /* Colour only, and no movement, so reduced motion needs no override. */
    transition:
      color var(--kx-motion-feedback-duration) var(--kx-motion-easing-enter),
      background-color var(--kx-motion-feedback-duration) var(--kx-motion-easing-enter);
  }

  button:enabled:hover {
    background: var(--kx-color-action-secondary-background-hover);
  }

  button:enabled:active {
    background: var(--kx-color-action-secondary-background-pressed);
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

  :host([size="sm"]) button {
    min-height: var(--kx-size-control-height-sm);
  }

  :host([size="lg"]) button {
    min-height: var(--kx-size-control-height-lg);
  }
`;

/** Primary and danger have no border tokens, so their border is there but clear. */
function filled(variant: "primary" | "danger") {
  const host = unsafeCSS(`:host([variant="${variant}"])`);
  const color = (part: string) => unsafeCSS(`var(--kx-color-action-${variant}-${part})`);
  return css`
    ${host} button {
      color: ${color("foreground-default")};
      background: ${color("background-default")};
      border-color: transparent;
    }

    ${host} button:enabled:hover {
      background: ${color("background-hover")};
    }

    ${host} button:enabled:active {
      background: ${color("background-pressed")};
    }

    ${host} button:disabled {
      color: ${color("foreground-disabled")};
      background: ${color("background-disabled")};
    }
  `;
}

export const styles = css`
  ${base} ${filled("primary")} ${filled("danger")}
`;
