import { css } from "lit";
import { styles as inputStyles } from "../input/styles";

// Spacing is in margins, not a grid gap, so the empty error region takes no room.
const field = css`
  :host {
    display: grid;
  }

  label,
  p {
    margin: 0;
    font-family: var(--kx-typography-small-font-family);
    font-size: var(--kx-typography-small-font-size);
    font-weight: var(--kx-typography-small-font-weight);
    line-height: var(--kx-typography-small-line-height);
    color: var(--kx-color-text-secondary);
  }

  label {
    justify-self: start;
    font-family: var(--kx-typography-label-font-family);
    font-size: var(--kx-typography-label-font-size);
    font-weight: var(--kx-typography-label-font-weight);
    line-height: var(--kx-typography-label-line-height);
    color: var(--kx-color-text-primary);
  }

  label,
  #description {
    margin-bottom: var(--kx-space-stack-tight);
  }

  label:has(+ #description) {
    margin-bottom: 0;
  }

  /* A heavier border as well as a red one, with the message below. */
  input[aria-invalid="true"] {
    border-width: var(--kx-border-width-strong);
    border-color: var(--kx-color-feedback-error-icon);
  }

  #error.shown {
    display: flex;
    align-items: start;
    gap: var(--kx-space-inline-tight);
    margin-top: var(--kx-space-stack-tight);
    color: var(--kx-color-feedback-error-foreground);
  }

  svg {
    flex: none;
    width: var(--kx-size-icon-sm);
    height: var(--kx-size-icon-sm);
    /* Centred on the first line of the message. */
    margin-top: calc((var(--kx-typography-small-line-height) - var(--kx-size-icon-sm)) / 2);
    fill: none;
    stroke: var(--kx-color-feedback-error-icon);
    stroke-width: var(--kx-border-width-strong);
    stroke-linecap: round;
  }
`;

export const styles = [inputStyles, field];
