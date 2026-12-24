import type { Decorator } from "@storybook/web-components-vite";
import { html } from "lit";
import { styleMap } from "lit/directives/style-map.js";

/**
 * A column flex box of the given height, as a full-height panel would be.
 *
 * @param height - The box's height, as CSS spells one.
 * @returns The decorator.
 */
export default function withFlexColumn(height: string): Decorator {
  return (story) =>
    html`<div
      style=${styleMap({ display: "flex", flexDirection: "column", height })}
    >${story()}</div>`;
}
