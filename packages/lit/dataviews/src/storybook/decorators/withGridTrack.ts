import type { Decorator } from "@storybook/web-components-vite";
import { html } from "lit";
import { styleMap } from "lit/directives/style-map.js";

/**
 * A one-track grid of the given width, as a page layout's column would be.
 *
 * @param width - The grid's width, as CSS spells one.
 * @returns The decorator.
 */
export default function withGridTrack(width: string): Decorator {
  return (story) =>
    html`<div
      style=${styleMap({ display: "grid", gridTemplateColumns: "1fr", width })}
    >${story()}</div>`;
}
