import type { Decorator } from "@storybook/web-components-vite";
import { html } from "lit";

/**
 * Draw the story inside the `.app` scope, which the table and its bars
 * assume: primary text there takes the application sizes, and the density
 * channel its application values. Both are inherited into each shadow root.
 */
const withAppScope: Decorator = (story) =>
  html`<div class="app">${story()}</div>`;

export default withAppScope;
