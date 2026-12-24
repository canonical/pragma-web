import type { Decorator } from "@storybook/web-components-vite";
import { html } from "lit";

/**
 * Draw the story in a right-to-left context: the direction is inherited
 * into each shadow root.
 */
const withRightToLeft: Decorator = (story) =>
  html`<div dir="rtl">${story()}</div>`;

export default withRightToLeft;
