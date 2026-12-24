import type { Decorator } from "@storybook/web-components-vite";
import { html } from "lit";
import { styleMap } from "lit/directives/style-map.js";

/**
 * Draw the story inside a frame of the given width, as a layout would.
 *
 * @param maxWidth - The frame's width, as CSS spells one.
 * @returns The decorator.
 */
export default function withFrame(maxWidth: string): Decorator {
  return (story) => html`<div style=${styleMap({ maxWidth })}>${story()}</div>`;
}
